import React, { useState, useEffect, useMemo } from 'react';
import { toast } from 'react-toastify';
import {
    FaTimes, FaSave, FaPlus, FaTrash, FaCalculator, FaEdit,
    FaMoneyBill, FaCreditCard, FaWallet, FaCheck, FaRobot,
    FaChevronDown, FaChevronUp, FaStore, FaExclamationTriangle
} from 'react-icons/fa';
import Loading from '../Loading';
import { formatCurrencyInput, formatDateForBackend, formatDateForDisplay, formatDateForDateInput, formatCurrency } from '../../utils/formattDateCurrency';
import { errorToastObject } from '../../utils/toastObject';
import { useRegistroCaixaPontoExtra } from '../../hooks/useRegistroCaixaPontoExtra';
import { haveCaixaRecordsChanged } from '../../utils/recordComparison';

export default function RegistroCaixaPontoExtraModal({
    isOpen,
    onClose,
    registroCaixaPontoExtra,
    multipleEntries: initialMultipleEntries = false,
    initialRegistros = [],
    onSave,
    tiposPagamento,
    categoriasPagamento,
    pontosExtras,
    lojas,
    userId,
    isSistema = false,
    allowEditSistema = false
}) {
    // Get functions from the hook
    const {
        createRegistroCaixaPontoExtra,
        createManyRegistrosCaixaPontoExtra,
        updateRegistroCaixaPontoExtra,
        updateManyRegistrosCaixaPontoExtra,
    } = useRegistroCaixaPontoExtra();

    const [isLoading, setIsLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [originalData, setOriginalData] = useState(null);
    const [multipleEntries, setMultipleEntries] = useState(initialMultipleEntries);
    const [registros, setRegistros] = useState([]);
    const [selectedLoja, setSelectedLoja] = useState('');

    // New state for expandable summary
    const [isBreakdownExpanded, setIsBreakdownExpanded] = useState(false);
    const [expandedStores, setExpandedStores] = useState({});
    const [expandedStoreDetails, setExpandedStoreDetails] = useState({});

    // Base form data
    const [baseFormData, setBaseFormData] = useState({
        data: formatDateForDisplay(new Date()),
        ponto_extra_id: '',
        loja_id: '',
        descricao: '',
        userId: userId || '',
        sistema: isSistema
    });

    // Payment entry for single record mode
    const [paymentForm, setPaymentForm] = useState({
        tipo_pagamento_id: '',
        categoria_pagamento_id: '',
        valor: 0,
        displayValue: ''
    });

    // Filter pontos extra based on selected loja
    const filteredPontosExtra = useMemo(() => {
        if (!selectedLoja || !pontosExtras) return [];
        return pontosExtras.filter(pontoExtra => pontoExtra.loja_id === selectedLoja);
    }, [selectedLoja, pontosExtras]);

    // Toggle expansion for a specific store
    const toggleStoreExpansion = (storeId) => {
        setExpandedStores(prev => ({
            ...prev,
            [storeId]: !prev[storeId]
        }));
    };

    // Calculate totals with breakdown by store and ponto extra
    const {
        totalManual,
        totalSistema,
        countManual,
        countSistema,
        storeBreakdown
    } = useMemo(() => {
        if (!multipleEntries || registros.length === 0) {
            return {
                totalManual: 0,
                totalSistema: 0,
                countManual: 0,
                countSistema: 0,
                storeBreakdown: {}
            };
        }

        let manualSum = 0;
        let sistemaSum = 0;
        let manualCount = 0;
        let sistemaCount = 0;
        let storeBreakdown = {};

        registros.forEach(registro => {
            const valor = parseFloat(registro.valor) || 0;

            // Get ponto extra details
            const pontoExtra = pontosExtras?.find(p => p.id === registro.ponto_extra_id);
            if (!pontoExtra) return; // Skip if ponto extra not found

            const lojaId = pontoExtra.loja_id;
            const lojaNome = lojas?.find(l => l.id === lojaId)?.nome || 'Loja Desconhecida';
            const pontoExtraId = registro.ponto_extra_id;
            const pontoExtraNome = pontoExtra.nome || 'Ponto Extra Desconhecido';
            const data = registro.data;

            // Initialize store in breakdown if not exists
            if (!storeBreakdown[lojaId]) {
                storeBreakdown[lojaId] = {
                    id: lojaId,
                    nome: lojaNome,
                    totalManual: 0,
                    totalSistema: 0,
                    countManual: 0,
                    countSistema: 0,
                    pontosExtras: {},
                    dateBreakdown: {}
                };
            }

            // Initialize ponto extra in store if not exists
            if (!storeBreakdown[lojaId].pontosExtras[pontoExtraId]) {
                storeBreakdown[lojaId].pontosExtras[pontoExtraId] = {
                    id: pontoExtraId,
                    nome: pontoExtraNome,
                    totalManual: 0,
                    totalSistema: 0,
                    countManual: 0,
                    countSistema: 0
                };
            }

            // Initialize date in store breakdown if not exists
            if (!storeBreakdown[lojaId].dateBreakdown[data]) {
                storeBreakdown[lojaId].dateBreakdown[data] = {
                    data: data,
                    totalManual: 0,
                    totalSistema: 0,
                    countManual: 0,
                    countSistema: 0,
                    registros: []
                };
            }

            // Add to date breakdown
            storeBreakdown[lojaId].dateBreakdown[data].registros.push(registro);

            if (registro.sistema) {
                sistemaSum += valor;
                sistemaCount++;
                storeBreakdown[lojaId].totalSistema += valor;
                storeBreakdown[lojaId].countSistema++;
                storeBreakdown[lojaId].pontosExtras[pontoExtraId].totalSistema += valor;
                storeBreakdown[lojaId].pontosExtras[pontoExtraId].countSistema++;
                storeBreakdown[lojaId].dateBreakdown[data].totalSistema += valor;
                storeBreakdown[lojaId].dateBreakdown[data].countSistema++;
            } else {
                manualSum += valor;
                manualCount++;
                storeBreakdown[lojaId].totalManual += valor;
                storeBreakdown[lojaId].countManual++;
                storeBreakdown[lojaId].pontosExtras[pontoExtraId].totalManual += valor;
                storeBreakdown[lojaId].pontosExtras[pontoExtraId].countManual++;
                storeBreakdown[lojaId].dateBreakdown[data].totalManual += valor;
                storeBreakdown[lojaId].dateBreakdown[data].countManual++;
            }
        });

        return {
            totalManual: manualSum,
            totalSistema: sistemaSum,
            countManual: manualCount,
            countSistema: sistemaCount,
            storeBreakdown
        };
    }, [multipleEntries, registros, lojas, pontosExtras]);

    // Get payment type icon based on name
    const getPaymentIcon = (nome) => {
        if (!nome) return <FaWallet />;

        const lowerName = nome.toLowerCase();
        if (lowerName.includes('dinheiro')) return <FaMoneyBill className="text-success" />;
        if (lowerName.includes('crédito')) return <FaCreditCard className="text-primary" />;
        if (lowerName.includes('débito')) return <FaCreditCard className="text-info" />;
        if (lowerName.includes('pix')) return <FaWallet className="text-warning" />;
        return <FaWallet />;
    };

    // Initialize form data when modal opens
    useEffect(() => {
        if (isOpen) {
            // Handle batch edit mode
            if (initialMultipleEntries && initialRegistros.length > 0) {
                // Enable multiple entries mode
                setMultipleEntries(true);

                // Use the provided initialRegistros
                setRegistros(initialRegistros.map(registro => {
                    // Format the display value for currency
                    const displayValue = typeof registro.valor === 'number'
                        ? registro.valor.toLocaleString('pt-BR', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2
                        })
                        : registro.valor || '0,00';

                    // Handle date with timezone awareness
                    const datePart = registro.data.split('T')[0];
                    const formattedDate = formatDateForDisplay(new Date(`${datePart}T12:00:00`));

                    // Get the loja_id from the ponto extra if available
                    const pontoExtraObj = pontosExtras?.find(p => p.id === registro.ponto_extra_id);
                    const loja_id = pontoExtraObj?.loja_id || '';

                    return {
                        ...registro,
                        data: formattedDate,
                        displayValue: displayValue,
                        sistema: registro.sistema || isSistema,
                        loja_id: loja_id,
                        // Also ensure we have the tipo and categoria objects for display
                        tipoPagamento: tiposPagamento?.find(t => t.id === registro.tipo_pagamento_id),
                        categoriaPagamento: categoriasPagamento?.find(c => c.id === registro.categoria_pagamento_id),
                        pontoExtra: pontosExtras?.find(p => p.id === registro.ponto_extra_id)
                    };
                }));

                // Set form data to default or first item values for convenience
                if (initialRegistros.length > 0) {
                    const firstItem = initialRegistros[0];
                    const pontoExtraObj = pontosExtras?.find(p => p.id === firstItem.ponto_extra_id);
                    const loja_id = pontoExtraObj?.loja_id || '';

                    setBaseFormData({
                        id: '',
                        data: formatDateForDisplay(new Date()),
                        ponto_extra_id: firstItem.ponto_extra_id || '',
                        loja_id: loja_id,
                        descricao: '',
                        userId: userId || firstItem.userId || firstItem.user_id || '',
                        sistema: isSistema
                    });

                    // Set the selected loja
                    setSelectedLoja(loja_id);
                } else {
                    setBaseFormData({
                        id: '',
                        data: formatDateForDisplay(new Date()),
                        ponto_extra_id: '',
                        loja_id: '',
                        descricao: '',
                        userId: userId || '',
                        sistema: isSistema
                    });

                    // Reset selected loja
                    setSelectedLoja('');
                }

                // Reset payment form
                setPaymentForm({
                    tipo_pagamento_id: '',
                    categoria_pagamento_id: '',
                    valor: 0,
                    displayValue: ''
                });

                setOriginalData(null);
            }
            // Handle single record edit
            else if (registroCaixaPontoExtra) {
                // Extract date part and create a date with noon time to avoid timezone issues
                const datePart = registroCaixaPontoExtra.data.split('T')[0];
                const dateWithNoon = new Date(`${datePart}T12:00:00`);

                // Format dates for display
                const formattedData = {
                    ...registroCaixaPontoExtra,
                    data: formatDateForDisplay(dateWithNoon)
                };

                // Get the loja_id from the ponto extra if available
                const pontoExtraObj = pontosExtras?.find(p => p.id === registroCaixaPontoExtra.ponto_extra_id);
                const loja_id = pontoExtraObj?.loja_id || '';

                setBaseFormData({
                    id: formattedData.id || '',
                    data: formattedData.data,
                    ponto_extra_id: formattedData.ponto_extra_id || '',
                    loja_id: loja_id,
                    descricao: formattedData.descricao || '',
                    userId: userId || formattedData.user_id || '',
                    sistema: formattedData.sistema || isSistema
                });

                // Set the selected loja
                setSelectedLoja(loja_id);

                setOriginalData(formattedData);

                // Set payment form with the registro's payment data
                setPaymentForm({
                    tipo_pagamento_id: registroCaixaPontoExtra.tipo_pagamento_id || '',
                    categoria_pagamento_id: registroCaixaPontoExtra.categoria_pagamento_id || '',
                    valor: typeof registroCaixaPontoExtra.valor === 'number' ? registroCaixaPontoExtra.valor :
                        parseFloat(String(registroCaixaPontoExtra.valor).replace(/\./g, '').replace(',', '.')) || 0,
                    displayValue: typeof registroCaixaPontoExtra.valor === 'number'
                        ? registroCaixaPontoExtra.valor.toLocaleString('pt-BR', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2
                        })
                        : registroCaixaPontoExtra.valor || '0,00'
                });

                // Single record edit
                setMultipleEntries(false);
                setRegistros([]);
            }
            // New record
            else {
                setBaseFormData({
                    id: '',
                    data: formatDateForDisplay(new Date()),
                    ponto_extra_id: '',
                    loja_id: '',
                    descricao: '',
                    userId: userId || '',
                    sistema: isSistema
                });

                // Reset selected loja
                setSelectedLoja('');

                setOriginalData(null);

                // Reset payment form
                setPaymentForm({
                    tipo_pagamento_id: '',
                    categoria_pagamento_id: '',
                    valor: 0,
                    displayValue: ''
                });

                setRegistros([]);

                // Use the provided multipleEntries flag
                setMultipleEntries(initialMultipleEntries);
            }

            // Reset errors
            setErrors({});
        }
    }, [isOpen, registroCaixaPontoExtra, initialMultipleEntries, initialRegistros, userId, tiposPagamento, categoriasPagamento, pontosExtras, isSistema]);

    // Update baseFormData.loja_id when selectedLoja changes
    useEffect(() => {
        if (selectedLoja) {
            // Check if loja has changed before updating
            setBaseFormData(prev => {
                // Only reset ponto_extra_id if the loja has changed
                if (prev.loja_id !== selectedLoja) {
                    return { ...prev, loja_id: selectedLoja, ponto_extra_id: '' };
                }
                // Otherwise just update the loja_id
                return { ...prev, loja_id: selectedLoja };
            });
        }
    }, [selectedLoja]);

    const hasUnsavedChanges = () => {
        // For multiple entries mode
        if (multipleEntries && registros.length > 0) {
            // If we have no original registros but have current ones, there are changes
            if (initialRegistros.length === 0) {
                return true;
            }

            // If the count is different, there are changes
            if (registros.length !== initialRegistros.length) {
                return true;
            }

            try {
                // Create a deep copy of both arrays for comparison
                // and normalize the data formats to ensure consistent comparison
                const normalizedOriginal = initialRegistros.map(record => {
                    // Safely extract values with fallbacks
                    const valor = typeof record.valor === 'string'
                        ? parseFloat(record.valor.replace(/\./g, '').replace(',', '.'))
                        : parseFloat(record.valor) || 0;

                    // Handle date more safely
                    let dateStr = '';
                    try {
                        if (record.data) {
                            // If it's already a date string in YYYY-MM-DD format
                            if (typeof record.data === 'string' && /^\d{4}-\d{2}-\d{2}/.test(record.data)) {
                                dateStr = record.data.split('T')[0];
                            }
                            // If it's in DD-MM-YYYY format
                            else if (typeof record.data === 'string' && /^\d{2}-\d{2}-\d{4}/.test(record.data)) {
                                const [day, month, year] = record.data.split('-');
                                dateStr = `${year}-${month}-${day}`;
                            }
                            // Otherwise try to parse as date
                            else {
                                dateStr = new Date(record.data).toISOString().split('T')[0];
                            }
                        }
                    } catch (e) {
                        console.error("Error parsing date:", e, record.data);
                    }

                    return {
                        id: record.id || '',
                        descricao: record.descricao || '',
                        valor: valor,
                        data: dateStr,
                        tipo_pagamento_id: record.tipo_pagamento_id || record.tipoPagamento?.id || '',
                        categoria_pagamento_id: record.categoria_pagamento_id || record.categoriaPagamento?.id || '',
                        ponto_extra_id: record.ponto_extra_id || record.pontoExtra?.id || '',
                        loja_id: record.loja_id || '',
                        sistema: record.sistema || false
                    };
                });

                const normalizedCurrent = registros.map(record => {
                    // Same safe extraction for current records
                    const valor = typeof record.valor === 'string'
                        ? parseFloat(record.valor.replace(/\./g, '').replace(',', '.'))
                        : parseFloat(record.valor) || 0;

                    // Handle date more safely
                    let dateStr = '';
                    try {
                        if (record.data) {
                            // If it's already a date string in YYYY-MM-DD format
                            if (typeof record.data === 'string' && /^\d{4}-\d{2}-\d{2}/.test(record.data)) {
                                dateStr = record.data.split('T')[0];
                            }
                            // If it's in DD-MM-YYYY format
                            else if (typeof record.data === 'string' && /^\d{2}-\d{2}-\d{4}/.test(record.data)) {
                                const [day, month, year] = record.data.split('-');
                                dateStr = `${year}-${month}-${day}`;
                            }
                            // Otherwise try to parse as date
                            else {
                                dateStr = new Date(record.data).toISOString().split('T')[0];
                            }
                        }
                    } catch (e) {
                        console.error("Error parsing date:", e, record.data);
                    }

                    return {
                        id: record.id || '',
                        descricao: record.descricao || '',
                        valor: valor,
                        data: dateStr,
                        tipo_pagamento_id: record.tipo_pagamento_id || record.tipoPagamento?.id || '',
                        categoria_pagamento_id: record.categoria_pagamento_id || record.categoriaPagamento?.id || '',
                        ponto_extra_id: record.ponto_extra_id || record.pontoExtra?.id || '',
                        loja_id: record.loja_id || '',
                        sistema: record.sistema || false
                    };
                });

                console.log("Normalized original:", normalizedOriginal);
                console.log("Normalized current:", normalizedCurrent);

                // For simplicity, let's just compare the stringified versions
                // This is a simpler approach that might work better
                const originalJson = JSON.stringify(normalizedOriginal.sort((a, b) => (a.id || '').localeCompare(b.id || '')));
                const currentJson = JSON.stringify(normalizedCurrent.sort((a, b) => (a.id || '').localeCompare(b.id || '')));

                const hasChanges = originalJson !== currentJson;
                console.log("Has changes:", hasChanges);

                return hasChanges;
            } catch (error) {
                console.error("Error in hasUnsavedChanges comparison:", error);
                // If there's an error in comparison, assume there are changes to be safe
                return true;
            }
        }

        // For single entry mode
        if (originalData) {
            // For single record mode, we need to combine baseFormData and paymentForm
            const combinedRecord = {
                ...baseFormData,
                ...paymentForm
            };

            const hasChanges = haveCaixaRecordsChanged(combinedRecord, originalData);
            return hasChanges;
        }

        // For new entries, check if user has entered anything
        const hasEnteredData = baseFormData.descricao !== '' ||
            baseFormData.loja_id !== '' ||
            baseFormData.ponto_extra_id !== '' ||
            paymentForm.valor !== 0 ||
            paymentForm.tipo_pagamento_id !== '' ||
            paymentForm.categoria_pagamento_id !== '';

        return hasEnteredData;
    };

    // Handle form input changes
    const handleChange = (e) => {
        const { name, value } = e.target;

        if (name === 'data' && e.target.type === 'date') {
            // Date handling
            if (value) {
                const [year, month, day] = value.split('-');
                const formattedDate = `${day}-${month}-${year}`;
                setBaseFormData(prev => ({ ...prev, [name]: formattedDate }));
            } else {
                setBaseFormData(prev => ({ ...prev, [name]: '' }));
            }
        } else if (name === 'loja_id') {
            // When loja changes, update selectedLoja state and reset ponto_extra_id
            setSelectedLoja(value);
            setBaseFormData(prev => ({
                ...prev,
                [name]: value,
                ponto_extra_id: '' // Reset ponto_extra_id when loja changes
            }));
        } else {
            setBaseFormData(prev => ({ ...prev, [name]: value }));
        }

        // Clear error for this field when changed
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: null }));
        }
    };

    // Handle payment form changes
    const handlePaymentChange = (e) => {
        const { name, value } = e.target;

        if (name === 'valor') {
            // For currency field - use the formatCurrencyInput function
            if (value === '') {
                setPaymentForm(prev => ({
                    ...prev,
                    displayValue: '',
                    valor: 0
                }));
            } else {
                // Allow numeric input, comma, and dot
                if (/^[0-9.,]*$/.test(value)) {
                    // Remove existing formatting to get clean input
                    const cleanValue = value.replace(/\./g, '').replace(',', '');

                    // Format with thousands separators
                    const formattedValue = formatCurrencyInput(cleanValue);

                    // Convert to number for form data (replace formatting for parsing)
                    const numericValue = parseFloat(formattedValue.replace(/\./g, '').replace(',', '.')) || 0;

                    setPaymentForm(prev => ({
                        ...prev,
                        displayValue: formattedValue,
                        valor: numericValue
                    }));
                }
            }
        } else if (name === 'tipo_pagamento_id') {
            // Auto-select category when payment type changes
            const newPaymentForm = { ...paymentForm, [name]: value };

            // Find the selected payment type
            const selectedTipo = tiposPagamento?.find(tipo => tipo.id === value);

            // Auto-select matching category based on payment type
            if (selectedTipo?.tipo === 'DINHEIRO') {
                const dinheiroCategory = categoriasPagamento?.find(
                    categoria => categoria.nome === 'Dinheiro' && categoria.tipo_pagamento_id === value
                );

                if (dinheiroCategory) {
                    newPaymentForm.categoria_pagamento_id = dinheiroCategory.id;
                }
            } else if (selectedTipo?.tipo === 'BOLETO') {
                const boletoCategory = categoriasPagamento?.find(
                    categoria => categoria.nome === 'Boleto' && categoria.tipo_pagamento_id === value
                );

                if (boletoCategory) {
                    newPaymentForm.categoria_pagamento_id = boletoCategory.id;
                }
            } else if (selectedTipo?.tipo === 'VALE_PRESENTE') {
                const valePresenteCategory = categoriasPagamento?.find(
                    categoria => categoria.nome === 'Vale Presente' && categoria.tipo_pagamento_id === value
                );

                if (valePresenteCategory) {
                    newPaymentForm.categoria_pagamento_id = valePresenteCategory.id;
                }
            } else {
                // Reset category when changing to different payment type
                newPaymentForm.categoria_pagamento_id = '';
            }

            setPaymentForm(prev => ({ ...prev, ...newPaymentForm }));
        } else {
            setPaymentForm(prev => ({ ...prev, [name]: value }));
        }

        // Clear payment errors
        if (errors.payment) {
            setErrors(prev => ({ ...prev, payment: null }));
        }
    };

    // Handle currency blur to format properly
    const handleCurrencyBlur = () => {
        if (paymentForm.displayValue) {
            // Convert the display value to a number
            const numericValue = parseFloat(paymentForm.displayValue.replace(/\./g, '').replace(',', '.')) || 0;

            // Format with thousands separators and decimal comma
            const formatted = numericValue.toLocaleString('pt-BR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });

            setPaymentForm(prev => ({
                ...prev,
                displayValue: formatted,
                valor: numericValue
            }));
        } else {
            setPaymentForm(prev => ({
                ...prev,
                displayValue: '0,00',
                valor: 0
            }));
        }
    };

    // Validate the form
    const validateForm = () => {
        const newErrors = {};

        if (!baseFormData.loja_id) {
            newErrors.loja_id = 'Loja é obrigatória';
        }

        if (!baseFormData.ponto_extra_id) {
            newErrors.ponto_extra_id = 'Ponto Extra é obrigatório';
        }

        if (!baseFormData.data) {
            newErrors.data = 'Data é obrigatória';
        }

        // In single entry mode, require payment type and value
        if (!multipleEntries) {
            if (!paymentForm.tipo_pagamento_id) {
                newErrors.tipo_pagamento_id = 'Tipo de pagamento é obrigatório';
            }

            if (paymentForm.valor <= 0) {
                newErrors.valor = 'Valor deve ser maior que zero';
            }
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    // Check if editing is allowed based on sistema status
    const isEditingAllowed = () => {
        // If it's a system record, only allow editing if allowEditSistema is true
        if (baseFormData.sistema || isSistema) {
            return allowEditSistema;
        }
        // For regular records, always allow editing
        return true;
    };

    // Add current form to batch registros
    const addToBatch = () => {
        if (!validateForm()) {
            return;
        }

        // Check if editing is allowed for system records
        if (!isEditingAllowed()) {
            toast.warning('Registros do sistema não podem ser editados sem permissão especial.');
            return;
        }

        // Create a new registro with current form data and payment
        const newRegistro = {
            ...baseFormData,
            valor: paymentForm.valor,
            displayValue: paymentForm.displayValue,
            tipo_pagamento_id: paymentForm.tipo_pagamento_id,
            categoria_pagamento_id: paymentForm.categoria_pagamento_id,
            // Include the tipo pagamento and categoria pagamento objects for display
            tipoPagamento: tiposPagamento?.find(t => t.id === paymentForm.tipo_pagamento_id),
            categoriaPagamento: categoriasPagamento?.find(c => c.id === paymentForm.categoria_pagamento_id),
            pontoExtra: pontosExtras?.find(p => p.id === baseFormData.ponto_extra_id)
        };

        setRegistros(prev => [...prev, newRegistro]);

        // Reset payment form but keep the same ponto extra, loja and date for convenience
        setPaymentForm({
            tipo_pagamento_id: '',
            categoria_pagamento_id: '',
            valor: 0,
            displayValue: ''
        });

        toast.success('Registro adicionado à lista');
    };

    // Edit a registro in the batch
    const handleEditBatchItem = (index) => {
        const registro = registros[index];

        // Check if editing is allowed for system records
        if (registro.sistema && !allowEditSistema) {
            toast.warning('Registros do sistema não podem ser editados sem permissão especial.');
            return;
        }

        // Set the base form data
        setBaseFormData({
            id: registro.id || '',
            data: registro.data,
            loja_id: registro.loja_id || '',
            ponto_extra_id: registro.ponto_extra_id,
            descricao: registro.descricao || '',
            userId: userId || registro.userId || registro.user_id || '',
            sistema: registro.sistema || isSistema
        });

        // Update selected loja
        setSelectedLoja(registro.loja_id || '');

        // Set the payment form
        setPaymentForm({
            tipo_pagamento_id: registro.tipo_pagamento_id || '',
            categoria_pagamento_id: registro.categoria_pagamento_id || '',
            valor: registro.valor || 0,
            displayValue: registro.displayValue || (typeof registro.valor === 'number'
                ? registro.valor.toLocaleString('pt-BR', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                })
                : registro.valor || '0,00')
        });

        // Remove this item from the registros array
        removeFromBatch(index);

        // Scroll to the form
        setTimeout(() => {
            document.querySelector('form').scrollIntoView({ behavior: 'smooth' });
        }, 100);
    };

    // Remove a registro from the batch
    const removeFromBatch = (index) => {
        const registro = registros[index];

        // Check if editing is allowed for system records
        if (registro.sistema && !allowEditSistema) {
            toast.warning('Registros do sistema não podem ser removidos sem permissão especial.');
            return;
        }

        setRegistros(prev => prev.filter((_, i) => i !== index));
    };

    // Handle submit for both single and batch operations
    const handleSubmit = async (e) => {
        e.preventDefault();

        // Check if editing is allowed for system records
        if (!isEditingAllowed()) {
            toast.warning('Registros do sistema não podem ser editados sem permissão especial.');
            return;
        }

        // If multiple entries mode is on and we have registros, submit those
        if (multipleEntries && registros.length > 0) {
            setIsLoading(true);
            try {
                // Prepare data for submission
                const registrosToSubmit = registros.map(registro => ({
                    id: registro.id || undefined,
                    data: formatDateForBackend(registro.data),
                    ponto_extra_id: registro.ponto_extra_id,
                    descricao: registro.descricao || '',
                    userId: userId || registro.userId || registro.user_id,
                    valor: registro.valor,
                    tipo_pagamento_id: registro.tipo_pagamento_id,
                    categoria_pagamento_id: registro.categoria_pagamento_id,
                    sistema: registro.sistema || isSistema // Include sistema flag
                }));

                // Find original records to compare with current registros
                const recordsToUpdate = [];
                const recordsToCreate = [];

                // Process each registro with improved change detection
                for (const registro of registrosToSubmit) {
                    if (registro.id) {
                        // This is an existing record - check if it has changed
                        const originalRecord = initialRegistros.find(r => r.id === registro.id);

                        // If original record exists and has changed, add to update list
                        if (originalRecord && haveCaixaRecordsChanged(registro, originalRecord)) {
                            recordsToUpdate.push(registro);
                        }
                    } else {
                        // This is a new record
                        recordsToCreate.push(registro);
                    }
                }

                // Handle updates - use single or batch endpoint based on count
                if (recordsToUpdate.length > 0) {
                    if (recordsToUpdate.length === 1) {
                        // Use single update for just one record
                        await updateRegistroCaixaPontoExtra(recordsToUpdate[0]);
                        toast.success('Registro atualizado com sucesso!');
                    } else {
                        // Use batch update for multiple records
                        await updateManyRegistrosCaixaPontoExtra({ registros: recordsToUpdate });
                        toast.success(`${recordsToUpdate.length} registros atualizados com sucesso!`);
                    }
                }

                // Handle creates - use single or batch endpoint based on count
                if (recordsToCreate.length > 0) {
                    if (recordsToCreate.length === 1) {
                        // Use single create for just one record
                        await createRegistroCaixaPontoExtra(recordsToCreate[0]);
                        toast.success('Novo registro criado com sucesso!');
                    } else {
                        // Use batch create for multiple records
                        await createManyRegistrosCaixaPontoExtra({ registros: recordsToCreate });
                        toast.success(`${recordsToCreate.length} novos registros criados com sucesso!`);
                    }
                }

                // If nothing changed, show a message
                if (recordsToUpdate.length === 0 && recordsToCreate.length === 0) {
                    toast.info('Nenhuma alteração detectada');
                }

                if (onSave) onSave();
                onClose();
            } catch (error) {
                console.error('Failed to save batch registro caixa ponto extra:', error);
                toast.error(error.response?.data?.message || 'Falha ao salvar registros de caixa', errorToastObject);
            } finally {
                setIsLoading(false);
            }
            return;
        }

        // Otherwise, handle single registro submission
        if (!validateForm()) {
            return;
        }

        // For single record mode, we need to combine baseFormData and paymentForm
        const combinedRecord = {
            ...baseFormData,
            ...paymentForm
        };

        // Check if data has changed using the utility function
        if (registroCaixaPontoExtra && !haveCaixaRecordsChanged(combinedRecord, originalData)) {
            toast.info('Nenhuma alteração detectada');
            onClose();
            return;
        }

        setIsLoading(true);

        try {
            // Prepare data for submission - use the flat structure expected by the backend
            const dataToSubmit = {
                id: baseFormData.id || undefined,
                data: formatDateForBackend(baseFormData.data),
                ponto_extra_id: baseFormData.ponto_extra_id,
                descricao: baseFormData.descricao || '',
                userId: userId || baseFormData.userId || baseFormData.user_id,
                // Add payment data directly to the main object
                valor: paymentForm.valor,
                tipo_pagamento_id: paymentForm.tipo_pagamento_id,
                categoria_pagamento_id: paymentForm.categoria_pagamento_id,
                sistema: baseFormData.sistema || isSistema // Include sistema flag
            };

            if (registroCaixaPontoExtra) {
                // Update existing registro
                await updateRegistroCaixaPontoExtra(dataToSubmit);
                toast.success('Registro de caixa atualizado com sucesso!');
            } else {
                // Create new registro
                await createRegistroCaixaPontoExtra(dataToSubmit);
                toast.success('Registro de caixa criado com sucesso!');
            }

            if (onSave) onSave();
            onClose();
        } catch (error) {
            console.error('Failed to save registro caixa ponto extra:', error);
            toast.error(error.response?.data?.message || 'Falha ao salvar registro de caixa', errorToastObject);
        } finally {
            setIsLoading(false);
        }
    };

    // Handle modal close
    const handleCloseModal = () => {
        // Check if there are unsaved changes
        if (!hasUnsavedChanges()) {
            onClose();
            return;
        }

        // Show confirmation toast with buttons
        toast.info(
            <div>
                <p className="mb-2">Você tem alterações não salvas. Deseja descartar?</p>
                <div className="flex justify-end gap-2">
                    <button
                        className="btn btn-xs btn-ghost"
                        onClick={() => toast.dismiss()}
                    >
                        Cancelar
                    </button>
                    <button
                        className="btn btn-xs btn-error"
                        onClick={() => {
                            toast.dismiss();
                            onClose();
                        }}
                    >
                        Descartar
                    </button>
                </div>
            </div>,
            {
                position: "top-center",
                autoClose: false,
                closeOnClick: false,
                draggable: false,
                closeButton: false,
                toastId: "discard-changes-confirm"
            }
        );
    };

    const handleBackdropClick = (e) => {
        // Only process if clicked directly on the backdrop
        if (e.target === e.currentTarget) {
            e.stopPropagation();
            handleCloseModal();
        }
    };

    // Filter categorias based on selected tipo
    const filteredCategorias = useMemo(() => {
        if (!paymentForm.tipo_pagamento_id || !categoriasPagamento) return [];

        return categoriasPagamento.filter(
            categoria => categoria.tipo_pagamento_id === paymentForm.tipo_pagamento_id
        );
    }, [paymentForm.tipo_pagamento_id, categoriasPagamento]);

    if (!isOpen) return null;

    return (
        <dialog open={isOpen} className="modal modal-bottom sm:modal-middle">
            <div className="modal-box max-w-3xl p-3 border-1 border-white">
                {/* Header */}
                <div className="flex justify-between items-center mb-2">
                    <h3 className="text-base font-medium flex items-center gap-2">
                        {baseFormData.sistema || isSistema ? (
                            <FaRobot className="text-info" title="Registro do Sistema" />
                        ) : null}
                        {registroCaixaPontoExtra ? 'Editar Registro de Caixa - Ponto Extra' :
                            initialMultipleEntries && initialRegistros.length > 0 ? 'Editar Registros em Lote - Ponto Extra' :
                                'Novo Registro de Caixa - Ponto Extra'}
                        {baseFormData.sistema || isSistema ? (
                            <span className="badge badge-sm badge-info">Sistema</span>
                        ) : null}
                    </h3>
                    <button
                        onClick={handleCloseModal}
                        className="btn btn-xs btn-circle btn-ghost"
                    >
                        <FaTimes />
                    </button>
                </div>

                {isLoading ? (
                    <Loading />
                ) : (
                    <>
                        {/* System record warning */}
                        {(baseFormData.sistema || isSistema) && !allowEditSistema && (
                            <div className="alert alert-warning mb-3 py-2">
                                <div className="flex items-center gap-2">
                                    <FaRobot size={16} />
                                    <span className="text-xs">
                                        Este é um registro gerado pelo sistema. Você está no modo de visualização.
                                    </span>
                                </div>
                            </div>
                        )}

                        {/* Multiple entries toggle - only for new registros */}
                        {!registroCaixaPontoExtra && !initialRegistros.length && (
                            <div className="form-control mb-2">
                                <label className="label py-0 cursor-pointer justify-start gap-1">
                                    <input
                                        type="checkbox"
                                        checked={multipleEntries}
                                        onChange={() => setMultipleEntries(!multipleEntries)}
                                        className="checkbox checkbox-primary checkbox-xs"
                                        disabled={!isEditingAllowed()}
                                    />
                                    <span className="label-text text-xs">Adicionar múltiplos registros</span>
                                </label>
                            </div>
                        )}

                        {/* List of registros when in multiple mode */}
                        {multipleEntries && registros.length > 0 && (
                            <div className="mb-2">
                                <h4 className="text-xs font-medium mb-1">Registros a serem salvos ({registros.length})</h4>
                                <div className={`overflow-x-auto ${registros.length > 8 ? 'max-h-80 overflow-y-auto' : ''}`}>
                                    <table className="table table-xs w-full">
                                        <thead>
                                            <tr>
                                                <th className="text-xs">Descrição</th>
                                                <th className="text-xs">Valor</th>
                                                <th className="text-xs">Categoria</th>
                                                <th className="text-xs">Ponto Extra</th>
                                                <th className="text-xs">Data</th>
                                                <th className="text-xs">Sistema</th>
                                                <th className="text-xs">Ações</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {registros.map((registro, index) => (
                                                <tr
                                                    key={index}
                                                    className={`text-xs hover:bg-base-200 cursor-pointer transition-colors duration-150 ${registro.sistema ? 'bg-base-200' : ''
                                                        }`}
                                                    onDoubleClick={() => handleEditBatchItem(index)}
                                                    title="Duplo clique para editar"
                                                >
                                                    <td className="flex items-center gap-1">
                                                        {registro.sistema && <FaRobot size={10} className="text-info" title="Registro do Sistema" />}
                                                        {registro.descricao || '-'}
                                                    </td>
                                                    <td>R$ {registro.displayValue}</td>
                                                    <td className="flex items-center gap-1">
                                                        {registro.categoriaPagamento ? (
                                                            <>
                                                                {getPaymentIcon(registro.categoriaPagamento.nome)}
                                                                <span>{registro.categoriaPagamento.nome}</span>
                                                            </>
                                                        ) : registro.tipoPagamento && (
                                                            <>
                                                                {getPaymentIcon(registro.tipoPagamento.descricao)}
                                                                <span>{registro.tipoPagamento.descricao}</span>
                                                            </>
                                                        )}
                                                    </td>
                                                    <td>
                                                        {registro.pontoExtra?.nome || '-'}
                                                    </td>
                                                    <td>{formatDateForDisplay(registro.data)}</td>
                                                    <td className="text-xs">
                                                        {registro.sistema ? (
                                                            <span className="flex items-center gap-1 text-info">
                                                                <FaRobot size={10} />
                                                                <span>Sim</span>
                                                            </span>
                                                        ) : (
                                                            <span>Não</span>
                                                        )}
                                                    </td>
                                                    <td>
                                                        <div className="flex gap-1">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleEditBatchItem(index)}
                                                                className="btn btn-xs btn-ghost p-1 h-6 min-h-0"
                                                                title="Editar"
                                                                disabled={registro.sistema && !allowEditSistema}
                                                            >
                                                                <FaEdit size={10} />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => removeFromBatch(index)}
                                                                className="btn btn-xs btn-error btn-outline p-1 h-6 min-h-0"
                                                                title="Remover"
                                                                disabled={registro.sistema && !allowEditSistema}
                                                            >
                                                                <FaTrash size={10} />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Total Card */}
                                <div className="card bg-base-200 shadow-sm mt-2 p-2">
                                    <div className="flex justify-between items-center">
                                        <div className="flex items-center gap-1">
                                            <FaCalculator size={12} className="text-primary" />
                                            <span className="text-xs font-medium">Resumo</span>
                                        </div>
                                        <div className="flex flex-col items-end">
                                            <div className="flex items-center gap-1">
                                                <span className="text-xs">Registros:</span>
                                                <span className="text-xs font-bold">{registros.length}</span>
                                            </div>
                                            {countManual > 0 && (
                                                <div className="flex items-center gap-1">
                                                    <span className="text-xs">Total Manual:</span>
                                                    <span className="text-sm font-bold text-primary">{formatCurrency(totalManual)}</span>
                                                </div>
                                            )}
                                            {countSistema > 0 && (
                                                <div className="flex items-center gap-1">
                                                    <span className="text-xs">Total Sistema:</span>
                                                    <span className="text-sm font-bold text-info">{formatCurrency(totalSistema)}</span>
                                                </div>
                                            )}
                                            <div className="flex items-center gap-1">
                                                <span className="text-xs">Total Geral:</span>
                                                <span className="text-sm font-bold text-primary">{formatCurrency(totalManual + totalSistema)}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Enhanced breakdown by store with date details */}
                                    {Object.keys(storeBreakdown).length > 0 && (
                                        <div className="mt-2">
                                            <button
                                                type="button"
                                                onClick={() => setIsBreakdownExpanded(!isBreakdownExpanded)}
                                                className="btn btn-xs btn-ghost w-full flex justify-between items-center"
                                            >
                                                <span className="text-xs">Detalhes por Loja e Data</span>
                                                {isBreakdownExpanded ? <FaChevronUp size={10} /> : <FaChevronDown size={10} />}
                                            </button>

                                            {isBreakdownExpanded && (
                                                <div className="mt-2 w-full border-t border-base-300 pt-2">
                                                    <h5 className="text-xs font-medium mb-1">Detalhes por Loja e Data</h5>
                                                    <div className="space-y-2">
                                                        {Object.values(storeBreakdown).map((store) => {
                                                            const storeKey = store.id;
                                                            const isStoreExpanded = expandedStoreDetails[storeKey];

                                                            return (
                                                                <div key={store.id} className="bg-base-100 p-2 rounded border">
                                                                    <div
                                                                        className="flex justify-between items-center cursor-pointer"
                                                                        onClick={() => setExpandedStoreDetails(prev => ({
                                                                            ...prev,
                                                                            [storeKey]: !prev[storeKey]
                                                                        }))}
                                                                    >
                                                                        <span className="text-xs font-bold text-primary">
                                                                            <FaStore size={10} className="inline mr-1" />
                                                                            {store.nome} ({store.countManual + store.countSistema} registros)
                                                                        </span>
                                                                        <div className="flex items-center gap-2">
                                                                            <span className="text-xs font-bold">
                                                                                {formatCurrency(store.totalManual + store.totalSistema)}
                                                                            </span>
                                                                            {isStoreExpanded ?
                                                                                <FaChevronUp size={8} /> :
                                                                                <FaChevronDown size={8} />
                                                                            }
                                                                        </div>
                                                                    </div>

                                                                    {isStoreExpanded && (
                                                                        <div className="mt-2 space-y-1">
                                                                            {Object.values(store.dateBreakdown).map((dateGroup) => (
                                                                                <div key={dateGroup.data} className="bg-base-200 p-1 rounded">
                                                                                    <div className="flex justify-between items-center mb-1">
                                                                                        <span className="text-xs font-medium">
                                                                                            {dateGroup.data} ({dateGroup.countManual + dateGroup.countSistema})
                                                                                        </span>
                                                                                        <span className="text-xs font-bold">
                                                                                            {formatCurrency(dateGroup.totalManual + dateGroup.totalSistema)}
                                                                                        </span>
                                                                                    </div>
                                                                                    <div className="ml-1 space-y-0">
                                                                                        {dateGroup.registros.map((registro, idx) => (
                                                                                            <div key={idx} className="text-xs flex justify-between opacity-80">
                                                                                                <span className="truncate">
                                                                                                    • {formatCurrency(registro.valor)} - {registro.categoriaPagamento?.nome || registro.tipoPagamento?.descricao || 'N/A'} - {registro.pontoExtra?.nome || 'N/A'}
                                                                                                </span>
                                                                                                {registro.sistema && <span className="text-info text-xs">S</span>}
                                                                                            </div>
                                                                                        ))}
                                                                                    </div>
                                                                                </div>
                                                                            ))}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-2">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                {/* Loja */}
                                <div className="form-control">
                                    <label className="label py-0">
                                        <span className="label-text text-xs">Loja*</span>
                                    </label>
                                    <select
                                        name="loja_id"
                                        value={baseFormData.loja_id}
                                        onChange={handleChange}
                                        className={`select select-bordered select-sm w-full ${errors.loja_id ? 'select-error' : ''}`}
                                        disabled={!isEditingAllowed()}
                                    >
                                        <option value="">Selecione</option>
                                        {Array.isArray(lojas) && lojas.map(loja => (
                                            <option key={loja.id} value={loja.id}>{loja.nome}</option>
                                        ))}
                                    </select>
                                    {errors.loja_id && <span className="text-error text-xs mt-0.5">{errors.loja_id}</span>}
                                </div>

                                {/* Data */}
                                <div className="form-control">
                                    <label className="label py-0">
                                        <span className="label-text text-xs">Data*</span>
                                    </label>
                                    <input
                                        type="date"
                                        name="data"
                                        value={formatDateForDateInput(baseFormData.data)}
                                        onChange={handleChange}
                                        className={`input input-bordered input-sm w-full ${errors.data ? 'input-error' : ''}`}
                                        disabled={!isEditingAllowed()}
                                    />
                                    {errors.data && <span className="text-error text-xs mt-0.5">{errors.data}</span>}
                                </div>

                                {/* Ponto Extra */}
                                <div className="form-control md:col-span-2">
                                    <label className="label py-0">
                                        <span className="label-text text-xs">Ponto Extra*</span>
                                    </label>
                                    <select
                                        name="ponto_extra_id"
                                        value={baseFormData.ponto_extra_id}
                                        onChange={handleChange}
                                        className={`select select-bordered select-sm w-full ${errors.ponto_extra_id ? 'select-error' : ''}`}
                                        disabled={!baseFormData.loja_id || !isEditingAllowed()}
                                    >
                                        <option value="">Selecione</option>
                                        {filteredPontosExtra.length > 0 ? (
                                            filteredPontosExtra.map(pontoExtra => (
                                                <option key={pontoExtra.id} value={pontoExtra.id}>{pontoExtra.nome}</option>
                                            ))
                                        ) : (
                                            baseFormData.loja_id && (
                                                <option value="" disabled>
                                                    Nenhum ponto extra encontrado para esta loja
                                                </option>
                                            )
                                        )}
                                    </select>
                                    {errors.ponto_extra_id && <span className="text-error text-xs mt-0.5">{errors.ponto_extra_id}</span>}

                                    {baseFormData.loja_id && filteredPontosExtra.length === 0 && (
                                        <div className="mt-1 flex items-center gap-1 text-warning text-xs">
                                            <FaExclamationTriangle size={10} />
                                            <span>Esta loja não possui pontos extras cadastrados.</span>
                                        </div>
                                    )}
                                </div>

                                {/* Descrição */}
                                <div className="form-control md:col-span-2">
                                    <label className="label py-0">
                                        <span className="label-text text-xs">Descrição</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="descricao"
                                        value={baseFormData.descricao}
                                        onChange={handleChange}
                                        className="input input-bordered input-sm w-full"
                                        placeholder="Descrição opcional"
                                        disabled={!isEditingAllowed()}
                                    />
                                </div>

                                {/* Sistema toggle - only for admin users with special permissions */}
                                {allowEditSistema && (
                                    <div className="form-control md:col-span-2 mb-2">
                                        <label className="label py-0 cursor-pointer justify-start gap-2">
                                            <input
                                                type="checkbox"
                                                name="sistema"
                                                checked={baseFormData.sistema}
                                                onChange={(e) => setBaseFormData(prev => ({ ...prev, sistema: e.target.checked }))}
                                                className="checkbox checkbox-info checkbox-xs"
                                            />
                                            <div className="flex items-center gap-1">
                                                <FaRobot size={14} className="text-info" />
                                                <span className="label-text">Marcar como registro do sistema</span>
                                                <div className="tooltip" data-tip="Registros do sistema são gerados automaticamente e têm tratamento especial">
                                                    <span className="text-xs text-info cursor-help">(?)</span>
                                                </div>
                                            </div>
                                        </label>
                                    </div>
                                )}

                                {/* Payment Section */}
                                <div className="md:col-span-2 bg-base-200 p-2 rounded-lg">
                                    <h4 className="text-xs font-medium mb-2 flex items-center gap-2">
                                        Informações de Pagamento
                                        {baseFormData.sistema && <span className="badge badge-xs badge-info">Sistema</span>}
                                    </h4>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                                        {/* Tipo de Pagamento */}
                                        <div className="form-control">
                                            <label className="label py-0">
                                                <span className="label-text text-xs">Tipo de Pagamento*</span>
                                            </label>
                                            <select
                                                name="tipo_pagamento_id"
                                                value={paymentForm.tipo_pagamento_id}
                                                onChange={handlePaymentChange}
                                                className={`select select-bordered select-sm w-full ${errors.tipo_pagamento_id ? 'select-error' : ''}`}
                                                disabled={!isEditingAllowed()}
                                            >
                                                <option value="">Selecione</option>
                                                {Array.isArray(tiposPagamento) && tiposPagamento.map(tipo => (
                                                    <option key={tipo.id} value={tipo.id}>
                                                        {tipo.descricao}
                                                    </option>
                                                ))}
                                            </select>
                                            {errors.tipo_pagamento_id && <span className="text-error text-xs mt-0.5">{errors.tipo_pagamento_id}</span>}
                                        </div>

                                        {/* Categoria de Pagamento */}
                                        <div className="form-control">
                                            <label className="label py-0">
                                                <span className="label-text text-xs">Categoria de Pagamento</span>
                                            </label>
                                            <select
                                                name="categoria_pagamento_id"
                                                value={paymentForm.categoria_pagamento_id}
                                                onChange={handlePaymentChange}
                                                disabled={!paymentForm.tipo_pagamento_id || !isEditingAllowed()}
                                                className="select select-bordered select-sm w-full"
                                            >
                                                <option value="">Selecione</option>
                                                {filteredCategorias.map(categoria => (
                                                    <option key={categoria.id} value={categoria.id}>
                                                        {categoria.nome}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        {/* Valor */}
                                        <div className="form-control">
                                            <label className="label py-0">
                                                <span className="label-text text-xs">Valor*</span>
                                            </label>
                                            <div className="relative">
                                                <span className="absolute left-2 top-1/2 transform -translate-y-1/2 text-xs">R$</span>
                                                <input
                                                    type="text"
                                                    name="valor"
                                                    value={paymentForm.displayValue}
                                                    onChange={handlePaymentChange}
                                                    onBlur={handleCurrencyBlur}
                                                    className={`input input-bordered input-sm w-full pl-6 ${errors.valor ? 'input-error' : ''}`}
                                                    disabled={!isEditingAllowed()}
                                                />
                                            </div>
                                            {errors.valor && <span className="text-error text-xs mt-0.5">{errors.valor}</span>}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="modal-action mt-3 flex-wrap gap-1">
                                {multipleEntries && isEditingAllowed() && (
                                    <button
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        onClick={addToBatch}
                                        disabled={isLoading}
                                    >
                                        <FaPlus size={12} className="mr-1" />
                                        <span className="text-xs">Adicionar à Lista</span>
                                    </button>
                                )}

                                <button
                                    type="button"
                                    className="btn btn-outline btn-sm"
                                    onClick={handleCloseModal}
                                    disabled={isLoading}
                                >
                                    <span className="text-xs">Cancelar</span>
                                </button>

                                {isEditingAllowed() ? (
                                    <button
                                        type="submit"
                                        className="btn btn-primary btn-sm"
                                        disabled={isLoading || (multipleEntries && registros.length === 0)}
                                    >
                                        <FaSave size={12} className="mr-1" />
                                        <span className="text-xs">
                                            {isLoading ? 'Salvando...' : multipleEntries ? `Salvar (${registros.length})` : 'Salvar'}
                                        </span>
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        className="btn btn-sm"
                                        onClick={onClose}
                                    >
                                        <FaCheck size={12} className="mr-1" />
                                        <span className="text-xs">Fechar</span>
                                    </button>
                                )}
                            </div>
                        </form>
                    </>
                )}
            </div>

            <div className="modal-backdrop" onClick={handleBackdropClick}></div>
        </dialog>
    );
}







