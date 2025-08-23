import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { toast } from 'react-toastify';
import {
    FaTimes,
    FaSave,
    FaPlus,
    FaTrash,
    FaCalculator,
    FaEdit,
    FaMoneyBill,
    FaCreditCard,
    FaWallet, FaCheck,
    FaRobot,
    FaExclamationTriangle,
    FaStore,
    FaChevronDown,
    FaChevronUp,
    FaBuilding
} from 'react-icons/fa';
import Loading from '../Loading';
import {
    formatCurrencyInput,
    formatDateForBackend,
    formatDateForDisplay,
    formatDateForDateInput,
    formatCurrency,
    parseCurrencyValue
} from '../../utils/formattDateCurrency';
import { errorToastObject } from '../../utils/toastObject';
import { useRegistroCaixaVendaCorporativa } from '../../hooks/useRegistroCaixaVendaCorporativa';
import { haveCaixaRecordsChanged } from '../../utils/recordComparison';

export default function RegistroCaixaVendaCorporativaModal({
    isOpen,
    onClose,
    initialData = null,
    multipleEntries: initialMultipleEntries = false,
    onSave,
    tiposPagamento = [],
    categoriasPagamento = [],
    lojas = [],
    vendasCorporativas = [],
    userId,
    isSistema = false,
    allowEditSistema = false
}) {
    // Get functions from the hook
    const {
        createRegistroCaixaVendaCorporativa,
        createManyRegistrosCaixaVendaCorporativa,
        updateRegistroCaixaVendaCorporativa,
        updateManyRegistrosCaixaVendaCorporativa,
        //deleteRegistroCaixaVendaCorporativa,
        deleteManyRegistroCaixaVendaCorporativa
    } = useRegistroCaixaVendaCorporativa();

    const [isLoading, setIsLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [originalData, setOriginalData] = useState(null);
    const [multipleEntries, setMultipleEntries] = useState(initialMultipleEntries);
    const [registros, setRegistros] = useState([]);
    const [isBreakdownExpanded, setIsBreakdownExpanded] = useState(false);
    const [expandedStoreDetails, setExpandedStoreDetails] = useState({});
    const [selectedLoja, setSelectedLoja] = useState('');
    const [editingRegistroIndex, setEditingRegistroIndex] = useState(null);

    // Base form data
    const [baseFormData, setBaseFormData] = useState({
        data: formatDateForDisplay(new Date()),
        loja_id: '',
        venda_corporativa_id: '',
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

    // Track previous selected loja to prevent infinite loops
    const prevSelectedLojaRef = useRef('');
    const initializationCompleted = useRef(false);

    // Filter vendas corporativas based on selected loja
    const filteredVendasCorporativas = useMemo(() => {
        if (!selectedLoja) return [];
        return vendasCorporativas.filter(venda => venda.loja_id === selectedLoja);
    }, [vendasCorporativas, selectedLoja]);

    // Filter categorias based on selected tipo
    const filteredCategoriasPagamento = useMemo(() => {
        if (!paymentForm.tipo_pagamento_id) return [];
        return categoriasPagamento.filter(
            categoria => categoria.tipo_pagamento_id === paymentForm.tipo_pagamento_id
        );
    }, [paymentForm.tipo_pagamento_id, categoriasPagamento]);

    // Calculate total from all registros in batch mode
    const {
        totalManual,
        totalSistema,
        countSistema,
        countManual,
        storeBreakdown
    } = useMemo(() => {
        if (!multipleEntries || registros.length === 0) {
            return {
                totalManual: 0,
                totalSistema: 0,
                countSistema: 0,
                countManual: 0,
                storeBreakdown: {}
            };
        }

        let manualSum = 0;
        let sistemaSum = 0;
        let sistemaCount = 0;
        let manualCount = 0;
        let storeBreakdown = {};

        registros.forEach(registro => {
            const valor = parseCurrencyValue(registro.valor) || 0;
            const lojaId = registro.loja_id;
            const lojaNome = lojas?.find(l => l.id === lojaId)?.nome || 'Loja Desconhecida';
            const vendaId = registro.venda_corporativa_id;
            const vendaNome = vendasCorporativas?.find(v => v.id === vendaId)?.nome || 'Venda Desconhecida';

            // Initialize store in breakdown if not exists
            if (!storeBreakdown[lojaId]) {
                storeBreakdown[lojaId] = {
                    id: lojaId,
                    nome: lojaNome,
                    totalManual: 0,
                    totalSistema: 0,
                    countManual: 0,
                    countSistema: 0,
                    vendas: {}
                };
            }

            // Initialize venda in store breakdown if not exists
            if (!storeBreakdown[lojaId].vendas[vendaId]) {
                storeBreakdown[lojaId].vendas[vendaId] = {
                    id: vendaId,
                    nome: vendaNome,
                    total: 0,
                    count: 0
                };
            }

            if (registro.sistema) {
                sistemaSum += valor;
                sistemaCount++;
                storeBreakdown[lojaId].totalSistema += valor;
                storeBreakdown[lojaId].countSistema++;
            } else {
                manualSum += valor;
                manualCount++;
                storeBreakdown[lojaId].totalManual += valor;
                storeBreakdown[lojaId].countManual++;
            }

            // Update venda totals
            storeBreakdown[lojaId].vendas[vendaId].total += valor;
            storeBreakdown[lojaId].vendas[vendaId].count++;
        });

        return {
            totalManual: manualSum,
            totalSistema: sistemaSum,
            countSistema: sistemaCount,
            countManual: manualCount,
            storeBreakdown
        };
    }, [multipleEntries, registros, lojas, vendasCorporativas]);

    // Get payment type icon based on name
    const getPaymentIcon = useCallback((nome) => {
        if (!nome) return <FaWallet />;

        const lowerName = nome.toLowerCase();
        if (lowerName.includes('dinheiro')) return <FaMoneyBill className="text-success" />;
        if (lowerName.includes('crédito')) return <FaCreditCard className="text-primary" />;
        if (lowerName.includes('débito')) return <FaCreditCard className="text-info" />;
        if (lowerName.includes('pix')) return <FaWallet className="text-warning" />;
        return <FaWallet />;
    }, []);

    // Helper function to safely format dates
    const safeFormatDate = useCallback((dateString) => {
        if (!dateString) return formatDateForDisplay(new Date());

        try {
            // Handle different date formats
            let date;
            if (typeof dateString === 'string') {
                // Check if it's in DD-MM-YYYY format
                if (/^\d{2}-\d{2}-\d{4}/.test(dateString)) {
                    const [day, month, year] = dateString.split('-');
                    date = new Date(`${year}-${month}-${day}T12:00:00`);
                } else if (/^\d{2}\/\d{2}\/\d{4}/.test(dateString)) {
                    const [day, month, year] = dateString.split('/');
                    date = new Date(`${year}-${month}-${day}T12:00:00`);
                } else {
                    // Assume it's in a format Date can parse
                    date = new Date(dateString);
                }
            } else {
                date = new Date(dateString);
            }

            // Check if date is valid
            if (isNaN(date.getTime())) {
                console.warn("Invalid date:", dateString);
                return formatDateForDisplay(new Date());
            }

            return formatDateForDisplay(date);
        } catch (e) {
            console.error("Error formatting date:", e, dateString);
            return formatDateForDisplay(new Date());
        }
    }, []);

    // Check if editing is allowed for system records
    const isEditingAllowed = useCallback(() => {
        if (!baseFormData.sistema && !isSistema) return true;
        return allowEditSistema;
    }, [baseFormData.sistema, isSistema, allowEditSistema]);

    // Initialize batch edit mode
    const initializeBatchEdit = useCallback(() => {
        if (!initialData?.initialRegistros) return;

        console.log('Initializing batch edit with data:', initialData);

        setMultipleEntries(true);

        // Format and set registros
        const formattedRegistros = initialData.initialRegistros.map(registro => {
            // Handle the property name difference (vendasCorporativas vs vendaCorporativa)
            const vendaCorporativa = registro.vendasCorporativas || registro.vendaCorporativa;

            return {
                ...registro,
                data: safeFormatDate(registro.data),
                displayValue: formatCurrency(parseCurrencyValue(registro.valor)),//.replace('R$ ', ''),
                sistema: registro.sistema || isSistema,
                tipoPagamento: registro.tipoPagamento || tiposPagamento?.find(t => t.id === registro.tipo_pagamento_id),
                categoriaPagamento: registro.categoriaPagamento || categoriasPagamento?.find(c => c.id === registro.categoria_pagamento_id),
                vendaCorporativa: vendaCorporativa
            };
        });

        setRegistros(formattedRegistros);

        // Parse the date from initialData.date (DD/MM/YYYY format)
        let formattedDate = formatDateForDisplay(new Date());
        if (initialData.date) {
            // Check if the date is in DD/MM/YYYY format
            if (/^\d{2}\/\d{2}\/\d{4}$/.test(initialData.date)) {
                const [day, month, year] = initialData.date.split('/');
                formattedDate = `${day}-${month}-${year}`;
            } else {
                formattedDate = safeFormatDate(initialData.date);
            }
        }

        // Get loja_id and venda_corporativa_id from the first registro or from initialData
        const firstItem = formattedRegistros[0] || {};
        const lojaId = initialData.lojaId || firstItem.loja_id || '';
        const vendaCorporativaId = initialData.vendaCorporativaId || firstItem.venda_corporativa_id || '';

        // Set base form data
        setBaseFormData({
            id: '',
            data: formattedDate,
            loja_id: lojaId,
            venda_corporativa_id: vendaCorporativaId,
            descricao: '',
            userId: userId || '',
            sistema: isSistema
        });

        // Reset payment form
        setPaymentForm({
            tipo_pagamento_id: '',
            categoria_pagamento_id: '',
            valor: 0,
            displayValue: ''
        });

        // Store original data for change detection
        setOriginalData({
            initialRegistros: [...initialData.initialRegistros]
        });

        // Set selectedLoja to trigger the filtering of vendas corporativas
        if (lojaId) {
            prevSelectedLojaRef.current = lojaId;
            setSelectedLoja(lojaId);
        }

        console.log('Formatted registros:', formattedRegistros);
        console.log('Base form data set to:', {
            data: formattedDate,
            loja_id: lojaId,
            venda_corporativa_id: vendaCorporativaId
        });
    }, [initialData, isSistema, tiposPagamento, categoriasPagamento, userId, safeFormatDate]);

    // Initialize single edit mode
    const initializeSingleEdit = useCallback(() => {
        if (!initialData) return;

        setMultipleEntries(false);

        const formattedDate = safeFormatDate(initialData.data);
        const lojaId = initialData.loja_id || initialData.loja?.id || '';
        const vendaCorporativaId = initialData.venda_corporativa_id || initialData.vendaCorporativa?.id || '';

        // Set base form data
        setBaseFormData({
            id: initialData.id || '',
            data: formattedDate,
            loja_id: lojaId,
            venda_corporativa_id: vendaCorporativaId,
            descricao: initialData.descricao || '',
            userId: userId || initialData.user_id || '',
            sistema: initialData.sistema || isSistema
        });

        // Set payment form
        setPaymentForm({
            tipo_pagamento_id: initialData.tipo_pagamento_id || initialData.tipoPagamento?.id || '',
            categoria_pagamento_id: initialData.categoria_pagamento_id || initialData.categoriaPagamento?.id || '',
            valor: parseCurrencyValue(initialData.valor) || 0,
            displayValue: typeof initialData.valor === 'number'
                ? formatCurrencyInput(initialData.valor)
                : initialData.valor || ''
        });

        // Store original data for change detection
        setOriginalData({
            ...initialData,
            data: formattedDate,
            loja_id: lojaId,
            venda_corporativa_id: vendaCorporativaId
        });

        // Set selectedLoja to trigger the filtering of vendas corporativas
        if (lojaId) {
            prevSelectedLojaRef.current = lojaId;
            setSelectedLoja(lojaId);
        }
    }, [initialData, isSistema, userId, safeFormatDate]);

    // Initialize new record
    const initializeNewRecord = useCallback(() => {
        setMultipleEntries(initialMultipleEntries);

        // Set base form data
        setBaseFormData({
            id: '',
            data: formatDateForDisplay(new Date()),
            loja_id: '',
            venda_corporativa_id: '',
            descricao: '',
            userId: userId || '',
            sistema: isSistema
        });
        // Reset payment form
        setPaymentForm({
            tipo_pagamento_id: '',
            categoria_pagamento_id: '',
            valor: 0,
            displayValue: ''
        });

        // Clear original data
        setOriginalData(null);

        // Clear registros for multiple entries mode
        setRegistros([]);
    }, [initialMultipleEntries, userId, isSistema]);

    useEffect(() => {
        if (!isOpen) {
            // Reset the multipleEntries state to its initial value
            setMultipleEntries(initialMultipleEntries);

            // Also reset other state if needed
            setEditingRegistroIndex(null);
            setRegistros([]);
            setErrors({});

            // Don't reset baseFormData and paymentForm here as they'll be 
            // properly initialized when the modal opens again
        }
    }, [isOpen, initialMultipleEntries]);

    // Initialize form data when modal opens
    useEffect(() => {
        if (isOpen && !initializationCompleted.current) {
            initializationCompleted.current = true;

            console.log('Initializing modal with data:', initialData);

            // Handle batch edit mode
            if (initialData?.batchEdit && Array.isArray(initialData.initialRegistros)) {
                initializeBatchEdit();
            }
            // Handle single record edit
            else if (initialData && !initialData.batchEdit) {
                initializeSingleEdit();
            }
            // New record
            else {
                initializeNewRecord();
            }

            // Reset errors
            setErrors({});
        } else if (!isOpen) {
            initializationCompleted.current = false;
        }
    }, [isOpen, initialData, initializeBatchEdit, initializeSingleEdit, initializeNewRecord]);

    // Update selectedLoja when loja_id changes
    useEffect(() => {
        if (baseFormData.loja_id && baseFormData.loja_id !== prevSelectedLojaRef.current) {
            prevSelectedLojaRef.current = baseFormData.loja_id;
            setSelectedLoja(baseFormData.loja_id);
        }
    }, [baseFormData.loja_id]);

    // Handle base form changes
    const handleChange = useCallback((e) => {
        const { name, value } = e.target;
        setBaseFormData(prev => ({ ...prev, [name]: value }));

        // Clear errors for this field
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }));
        }

        // If loja_id changes, reset venda_corporativa_id
        if (name === 'loja_id' && value !== baseFormData.loja_id) {
            setBaseFormData(prev => ({ ...prev, venda_corporativa_id: '' }));
        }
    }, [baseFormData.loja_id, errors]);

    // Handle payment form changes
    const handlePaymentChange = useCallback((e) => {
        const { name, value } = e.target;

        if (name === 'valor') {
            // Format currency input
            const formattedValue = formatCurrencyInput(value);
            const numericValue = parseCurrencyValue(formattedValue);

            setPaymentForm(prev => ({
                ...prev,
                valor: numericValue,
                displayValue: formattedValue || ''
            }));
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

        // Clear errors for this field
        if (errors[`payment_${name}`]) {
            setErrors(prev => ({ ...prev, [`payment_${name}`]: '' }));
        }
    }, [errors, paymentForm, tiposPagamento, categoriasPagamento]);

    // Validate form
    const validateForm = useCallback(() => {
        const newErrors = {};

        // Validate base form data
        if (!baseFormData.data) newErrors.data = 'Data é obrigatória';
        if (!baseFormData.loja_id) newErrors.loja_id = 'Loja é obrigatória';
        if (!baseFormData.venda_corporativa_id) newErrors.venda_corporativa_id = 'VCG é obrigatória';

        // In single entry mode, validate payment form
        if (!multipleEntries) {
            if (!paymentForm.tipo_pagamento_id) newErrors.payment_tipo_pagamento_id = 'Tipo de pagamento é obrigatório';
            if (!paymentForm.categoria_pagamento_id) newErrors.payment_categoria_pagamento_id = 'Categoria de pagamento é obrigatória';
            if (!paymentForm.valor) newErrors.payment_valor = 'Valor é obrigatório';
        }
        // In multiple entries mode, validate that we have at least one registro
        else if (registros.length === 0) {
            newErrors.registros = 'Adicione pelo menos um registro de pagamento';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    }, [baseFormData, paymentForm, multipleEntries, registros.length]);

    // Add payment to registros list
    const handleAddPayment = useCallback(() => {
        // Validate payment form
        const newErrors = {};
        if (!paymentForm.tipo_pagamento_id) newErrors.payment_tipo_pagamento_id = 'Tipo de pagamento é obrigatório';
        if (!paymentForm.categoria_pagamento_id) newErrors.payment_categoria_pagamento_id = 'Categoria de pagamento é obrigatória';
        if (!paymentForm.valor) newErrors.payment_valor = 'Valor é obrigatório';

        if (Object.keys(newErrors).length > 0) {
            setErrors(prev => ({ ...prev, ...newErrors }));
            return;
        }

        // If editing an existing registro, update it
        if (editingRegistroIndex !== null) {
            setRegistros(prev => {
                const updated = [...prev];
                updated[editingRegistroIndex] = {
                    ...updated[editingRegistroIndex],
                    // Update payment-related fields
                    tipo_pagamento_id: paymentForm.tipo_pagamento_id,
                    categoria_pagamento_id: paymentForm.categoria_pagamento_id,
                    valor: paymentForm.valor,
                    displayValue: paymentForm.displayValue,
                    tipoPagamento: tiposPagamento.find(t => t.id === paymentForm.tipo_pagamento_id),
                    categoriaPagamento: categoriasPagamento.find(c => c.id === paymentForm.categoria_pagamento_id),
                    // Also update base form fields
                    data: baseFormData.data,
                    loja_id: baseFormData.loja_id,
                    venda_corporativa_id: baseFormData.venda_corporativa_id,
                    descricao: baseFormData.descricao,
                    vendaCorporativa: vendasCorporativas.find(v => v.id === baseFormData.venda_corporativa_id)
                };
                return updated;
            });
            setEditingRegistroIndex(null);
        } else {
            // Add new registro
            const newRegistro = {
                id: '', // Will be assigned by the server
                data: baseFormData.data,
                loja_id: baseFormData.loja_id,
                venda_corporativa_id: baseFormData.venda_corporativa_id,
                descricao: baseFormData.descricao,
                userId: baseFormData.userId,
                tipo_pagamento_id: paymentForm.tipo_pagamento_id,
                categoria_pagamento_id: paymentForm.categoria_pagamento_id,
                valor: paymentForm.valor,
                displayValue: paymentForm.displayValue || '',
                sistema: baseFormData.sistema,
                tipoPagamento: tiposPagamento.find(t => t.id === paymentForm.tipo_pagamento_id),
                categoriaPagamento: categoriasPagamento.find(c => c.id === paymentForm.categoria_pagamento_id),
                vendaCorporativa: vendasCorporativas.find(v => v.id === baseFormData.venda_corporativa_id)
            };

            setRegistros(prev => [...prev, newRegistro]);
        }

        // Reset payment form
        setPaymentForm({
            tipo_pagamento_id: '',
            categoria_pagamento_id: '',
            valor: 0,
            displayValue: ''
        });

        // Clear payment errors
        setErrors(prev => {
            const updated = { ...prev };
            delete updated.payment_tipo_pagamento_id;
            delete updated.payment_categoria_pagamento_id;
            delete updated.payment_valor;
            delete updated.registros;
            return updated;
        });
    }, [paymentForm, baseFormData, editingRegistroIndex, tiposPagamento, categoriasPagamento, vendasCorporativas]);

    // Edit a registro from the list
    const handleEditRegistro = useCallback((index) => {
        const registro = registros[index];
        if (!registro) return;

        // Update base form data with values from the registro
        setBaseFormData(prev => ({
            ...prev,
            data: registro.data,
            loja_id: registro.loja_id,
            venda_corporativa_id: registro.venda_corporativa_id,
            descricao: registro.descricao || ''
        }));

        // Set payment form with registro data
        setPaymentForm({
            tipo_pagamento_id: registro.tipo_pagamento_id,
            categoria_pagamento_id: registro.categoria_pagamento_id,
            valor: registro.valor,
            displayValue: registro.displayValue
        });

        // Set editing index
        setEditingRegistroIndex(index);
    }, [registros]);

    // Delete a registro from the list
    const handleDeleteRegistro = useCallback((index) => {
        setRegistros(prev => prev.filter((_, i) => i !== index));

        // If we were editing this registro, reset editing state
        if (editingRegistroIndex === index) {
            setEditingRegistroIndex(null);
            setPaymentForm({
                tipo_pagamento_id: '',
                categoria_pagamento_id: '',
                valor: 0,
                displayValue: ''
            });
        } else if (editingRegistroIndex !== null && editingRegistroIndex > index) {
            // Adjust editing index if we delete a registro before the one being edited
            setEditingRegistroIndex(editingRegistroIndex - 1);
        }
    }, [editingRegistroIndex]);

    // Cancel editing a registro
    const handleCancelEdit = useCallback(() => {
        setEditingRegistroIndex(null);
        setPaymentForm({
            tipo_pagamento_id: '',
            categoria_pagamento_id: '',
            valor: 0,
            displayValue: ''
        });
    }, []);

    // Handle submit for both single and batch operations
    const handleSubmit = useCallback(async (e) => {
        e.preventDefault();

        // Check if editing is allowed for system records
        if (!isEditingAllowed()) {
            toast.warning('Registros do sistema não podem ser editados sem permissão especial.');
            return;
        }

        // Validate form
        if (!validateForm()) {
            toast.error('Por favor, corrija os erros no formulário antes de salvar.', errorToastObject);
            return;
        }

        // If multiple entries mode is on and we have registros, submit those
        if (multipleEntries) {
            setIsLoading(true);
            try {
                // Prepare data for submission
                const registrosToSubmit = registros.map(registro => ({
                    id: registro.id || undefined,
                    data: formatDateForBackend(registro.data),
                    loja_id: registro.loja_id,
                    venda_corporativa_id: registro.venda_corporativa_id,
                    descricao: registro.descricao || '',
                    userId: userId || registro.userId || registro.user_id,
                    valor: registro.valor,
                    tipo_pagamento_id: registro.tipo_pagamento_id,
                    categoria_pagamento_id: registro.categoria_pagamento_id,
                    sistema: registro.sistema || isSistema // Include sistema flag
                }));

                // Find original records to compare with current registros
                const initialRegistros = originalData?.initialRegistros || [];
                const recordsToUpdate = [];
                const recordsToCreate = [];

                // Track deleted records - records that were in initialRegistros but not in current registros
                const recordsToDelete = initialRegistros.filter(
                    originalRecord => !registros.some(r => r.id === originalRecord.id)
                );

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

                // If we have records to delete, that's a change
                const hasChanges = recordsToUpdate.length > 0 || recordsToCreate.length > 0 || recordsToDelete.length > 0;

                if (!hasChanges) {
                    toast.info('Nenhuma alteração detectada');
                    onClose();
                    setIsLoading(false);
                    return;
                }

                // Handle updates - use single or batch endpoint based on count
                if (recordsToUpdate.length > 0) {
                    if (recordsToUpdate.length === 1) {
                        // Use single update for just one record
                        await updateRegistroCaixaVendaCorporativa(recordsToUpdate[0]);
                        toast.success('Registro atualizado com sucesso!');
                    } else {
                        // Use batch update for multiple records
                        await updateManyRegistrosCaixaVendaCorporativa({ registros: recordsToUpdate });
                        toast.success(`${recordsToUpdate.length} registros atualizados com sucesso!`);
                    }
                }

                // Handle creates - use single or batch endpoint based on count
                if (recordsToCreate.length > 0) {
                    if (recordsToCreate.length === 1) {
                        // Use single create for just one record
                        await createRegistroCaixaVendaCorporativa(recordsToCreate[0]);
                        toast.success('Novo registro criado com sucesso!');
                    } else {
                        // Use batch create for multiple records
                        await createManyRegistrosCaixaVendaCorporativa({ registros: recordsToCreate });
                        toast.success(`${recordsToCreate.length} novos registros criados com sucesso!`);
                    }
                }

                // Handle deletes - if your API supports batch deletes
                if (recordsToDelete.length > 0) {
                    const idsToDelete = recordsToDelete
                        .filter(record => record.id) // Ensure we only include records with valid IDs
                        .map(record => record.id);

                    if (idsToDelete.length > 0) {
                        await deleteManyRegistroCaixaVendaCorporativa(idsToDelete);

                        if (idsToDelete.length === 1) {
                            toast.success('Registro removido com sucesso!');
                        } else {
                            toast.success(`${idsToDelete.length} registros removidos com sucesso!`);
                        }
                    }
                }

                if (onSave) onSave();
                onClose(true);
            } catch (error) {
                console.error('Failed to save batch registro caixa venda corporativa:', error);
                toast.error(error.response?.data?.message || 'Falha ao salvar registros de caixa', errorToastObject);
            } finally {
                setIsLoading(false);
            }
            return;
        }

        // Otherwise, handle single registro submission
        setIsLoading(true);
        try {
            const formData = {
                id: baseFormData.id || undefined,
                data: formatDateForBackend(baseFormData.data),
                loja_id: baseFormData.loja_id,
                venda_corporativa_id: baseFormData.venda_corporativa_id,
                descricao: baseFormData.descricao || '',
                userId: baseFormData.userId,
                valor: paymentForm.valor,
                tipo_pagamento_id: paymentForm.tipo_pagamento_id,
                categoria_pagamento_id: paymentForm.categoria_pagamento_id,
                sistema: baseFormData.sistema
            };

            // Check if we're updating or creating
            if (formData.id) {
                // Check if anything has changed
                if (originalData && !haveCaixaRecordsChanged(formData, originalData)) {
                    toast.info('Nenhuma alteração detectada');
                    onClose();
                    setIsLoading(false);
                    return;
                }

                await updateRegistroCaixaVendaCorporativa(formData);
                toast.success('Registro atualizado com sucesso!');
            } else {
                await createRegistroCaixaVendaCorporativa(formData);
                toast.success('Registro criado com sucesso!');
            }

            if (onSave) onSave();
            onClose(true);
        } catch (error) {
            console.error('Failed to save registro caixa venda corporativa:', error);
            toast.error(error.response?.data?.message || 'Falha ao salvar registro de caixa', errorToastObject);
        } finally {
            setIsLoading(false);
        }
    }, [
        isEditingAllowed, validateForm, multipleEntries, registros, originalData, userId, isSistema,
        baseFormData, paymentForm, onClose, onSave,
        createRegistroCaixaVendaCorporativa, createManyRegistrosCaixaVendaCorporativa,
        updateRegistroCaixaVendaCorporativa, updateManyRegistrosCaixaVendaCorporativa,
        deleteManyRegistroCaixaVendaCorporativa
    ]);

    // If modal is not open, don't render anything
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
                        {initialData && initialData.id ? 'Editar Registro de Caixa - VCG' :
                            initialData?.batchEdit ? 'Editar Registros em Lote - VCG' :
                                'Novo Registro de Caixa - VCG'}
                        {baseFormData.sistema || isSistema ? (
                            <span className="badge badge-sm badge-info">Sistema</span>
                        ) : null}
                    </h3>
                    <button
                        onClick={() => onClose()}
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
                        {!initialData?.id && !initialData?.batchEdit && (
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
                                                <th className="text-xs">VCG</th>
                                                <th className="text-xs">Data</th>
                                                <th className="text-xs">Sistema</th>
                                                <th className="text-xs">Ações</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {registros.map((registro, index) => (
                                                <tr
                                                    key={index}
                                                    className={`text-xs hover:bg-base-200 cursor-pointer transition-colors duration-150 ${registro.sistema ? 'bg-base-200' : ''}`}
                                                    onDoubleClick={() => handleEditRegistro(index)}
                                                    title="Duplo clique para editar"
                                                >
                                                    <td className="flex items-center gap-1">
                                                        {registro.sistema && <FaRobot size={10} className="text-info" title="Registro do Sistema" />}
                                                        {registro.descricao || '-'}
                                                    </td>
                                                    <td>{registro.displayValue}</td>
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
                                                        <div className="flex items-center gap-1">
                                                            <FaBuilding size={10} className="text-secondary" />
                                                            <span>{registro.vendaCorporativa?.nome || '-'}</span>
                                                        </div>
                                                    </td>
                                                    <td>{registro.data}</td>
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
                                                                onClick={() => handleEditRegistro(index)}
                                                                className="btn btn-xs btn-ghost p-1 h-6 min-h-0"
                                                                title="Editar"
                                                                disabled={registro.sistema && !allowEditSistema}
                                                            >
                                                                <FaEdit size={10} />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDeleteRegistro(index)}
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
                                {/* Enhanced Total Card with Store Breakdown */}
                                <div className="card bg-base-200 shadow-sm mt-2 p-2">
                                    <div className="flex justify-between items-center">
                                        <div className="flex items-center gap-1">
                                            <FaCalculator size={12} className="text-primary" />
                                            <span className="text-xs font-medium">Resumo</span>
                                        </div>
                                        <div className="flex flex-col items-end w-full">
                                            <div className="flex justify-between w-full items-center">
                                                <button
                                                    onClick={() => setIsBreakdownExpanded(!isBreakdownExpanded)}
                                                    className="btn btn-xs btn-ghost"
                                                    title={isBreakdownExpanded ? "Ocultar detalhes" : "Mostrar detalhes por loja"}
                                                >
                                                    {isBreakdownExpanded ?
                                                        <FaChevronUp size={10} /> :
                                                        <FaChevronDown size={10} />
                                                    }
                                                </button>
                                                <div className="flex items-center gap-1">
                                                    <span className="text-xs">Registros:</span>
                                                    <span className="text-xs font-bold">{registros.length}</span>
                                                </div>
                                            </div>

                                            {/* Show Manual total when manual entries exist */}
                                            {countManual > 0 && (
                                                <div className="flex items-center gap-1">
                                                    <span className="text-xs">Total:</span>
                                                    <span className="text-sm font-bold text-primary">{formatCurrency(totalManual)}</span>
                                                </div>
                                            )}

                                            {/* Show Sistema total when system entries exist */}
                                            {countSistema > 0 && (
                                                <div className="flex items-center gap-1">
                                                    <span className="text-xs">Total Sistema:</span>
                                                    <span className="text-sm font-bold text-info">{formatCurrency(totalSistema)}</span>
                                                </div>
                                            )}
                                            {/* Expandable Store Breakdown */}
                                            {isBreakdownExpanded && Object.keys(storeBreakdown).length > 0 && (
                                                <div className="mt-2 w-full border-t border-base-300 pt-2">
                                                    <h5 className="text-xs font-medium mb-1">Detalhes por Loja</h5>
                                                    <div className="overflow-x-auto">
                                                        <table className="table table-xs w-full">
                                                            <thead>
                                                                <tr>
                                                                    <th className="text-xs">Loja</th>
                                                                    <th className="text-xs text-right">Registros</th>
                                                                    <th className="text-xs text-right">Total</th>
                                                                    <th className="text-xs text-right">Total Sistema</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {Object.values(storeBreakdown).map((store) => (
                                                                    <tr key={store.id} className="text-xs">
                                                                        <td>{store.nome}</td>
                                                                        <td className="text-right">
                                                                            {store.countManual + store.countSistema}
                                                                        </td>
                                                                        <td className="text-right font-medium">
                                                                            {store.countManual > 0 ? formatCurrency(store.totalManual) : '-'}
                                                                        </td>
                                                                        <td className="text-right font-medium text-info">
                                                                            {store.countSistema > 0 ? formatCurrency(store.totalSistema) : '-'}
                                                                        </td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    </div>

                                                    {/* Enhanced VCGs Breakdown with Store Details Expansion */}
                                                    <h5 className="text-xs font-medium mb-1 mt-2">Detalhes por VCG</h5>
                                                    <div className="space-y-1">
                                                        {Object.values(storeBreakdown).map((store) => {
                                                            const isStoreExpanded = expandedStoreDetails[store.id];
                                                            return (
                                                                <div key={store.id} className="border border-base-300 rounded p-1">
                                                                    <div className="flex items-center justify-between">
                                                                        <button
                                                                            onClick={() => setExpandedStoreDetails(prev => ({
                                                                                ...prev,
                                                                                [store.id]: !prev[store.id]
                                                                            }))}
                                                                            className="flex items-center gap-1 text-xs font-medium hover:bg-base-300 p-1 rounded"
                                                                        >
                                                                            {isStoreExpanded ? <FaChevronUp size={8} /> : <FaChevronDown size={8} />}
                                                                            <FaStore size={8} className="text-primary" />
                                                                            <span>{store.nome}</span>
                                                                        </button>
                                                                        <div className="flex items-center gap-2 text-xs">
                                                                            <span>{store.countManual + store.countSistema} registros</span>
                                                                            <span className="font-medium">{formatCurrency(store.totalManual + store.totalSistema)}</span>
                                                                        </div>
                                                                    </div>

                                                                    {isStoreExpanded && (
                                                                        <div className="mt-1 ml-4 space-y-0.5">
                                                                            {Object.values(store.vendas).map(venda => (
                                                                                <div key={venda.id} className="flex justify-between items-center text-xs p-1 bg-base-100 rounded">
                                                                                    <div className="flex items-center gap-1">
                                                                                        <FaBuilding size={8} className="text-secondary" />
                                                                                        <span>{venda.nome}</span>
                                                                                    </div>
                                                                                    <div className="flex items-center gap-1">
                                                                                        <span className="text-gray-500">{venda.count} reg.</span>
                                                                                        <span className="font-medium">{formatCurrency(venda.total)}</span>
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
                                    </div>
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

                                {/* Venda Corporativa */}
                                <div className="form-control">
                                    <label className="label py-0">
                                        <span className="label-text text-xs">VCG*</span>
                                    </label>
                                    <select
                                        name="venda_corporativa_id"
                                        value={baseFormData.venda_corporativa_id}
                                        onChange={handleChange}
                                        className={`select select-bordered select-sm w-full ${errors.venda_corporativa_id ? 'select-error' : ''}`}
                                        disabled={!baseFormData.loja_id || !isEditingAllowed()}
                                    >
                                        <option value="">Selecione</option>
                                        {filteredVendasCorporativas.map(venda => (
                                            <option key={venda.id} value={venda.id}>
                                                {venda.nome}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.venda_corporativa_id && <span className="text-error text-xs mt-0.5">{errors.venda_corporativa_id}</span>}
                                    {baseFormData.loja_id && filteredVendasCorporativas.length === 0 && (
                                        <span className="text-warning text-xs mt-0.5">Nenhuma VCG encontrada para esta loja</span>
                                    )}
                                </div>

                                {/* Descrição */}
                                <div className="form-control">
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
                                                className={`select select-bordered select-sm w-full ${errors.payment_tipo_pagamento_id ? 'select-error' : ''}`}
                                                disabled={!isEditingAllowed()}
                                            >
                                                <option value="">Selecione</option>
                                                {Array.isArray(tiposPagamento) && tiposPagamento.map(tipo => (
                                                    <option key={tipo.id} value={tipo.id}>
                                                        {tipo.descricao}
                                                    </option>
                                                ))}
                                            </select>
                                            {errors.payment_tipo_pagamento_id && <span className="text-error text-xs mt-0.5">{errors.payment_tipo_pagamento_id}</span>}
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
                                                className={`select select-bordered select-sm w-full ${errors.payment_categoria_pagamento_id ? 'select-error' : ''}`}
                                            >
                                                <option value="">Selecione</option>
                                                {filteredCategoriasPagamento.map(categoria => (
                                                    <option key={categoria.id} value={categoria.id}>
                                                        {categoria.nome}
                                                    </option>
                                                ))}
                                            </select>
                                            {errors.payment_categoria_pagamento_id && <span className="text-error text-xs mt-0.5">{errors.payment_categoria_pagamento_id}</span>}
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
                                                    value={paymentForm.displayValue || ''}
                                                    onChange={handlePaymentChange}
                                                    className={`input input-bordered input-sm w-full pl-6 ${errors.payment_valor ? 'input-error' : ''}`}
                                                    disabled={!isEditingAllowed()}
                                                />
                                            </div>
                                            {errors.payment_valor && <span className="text-error text-xs mt-0.5">{errors.payment_valor}</span>}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="modal-action mt-3 flex-wrap gap-1">
                                {multipleEntries && isEditingAllowed() && (
                                    <button
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        onClick={handleAddPayment}
                                        disabled={isLoading || editingRegistroIndex !== null}
                                    >
                                        <FaPlus size={12} className="mr-1" />
                                        <span className="text-xs">Adicionar à Lista</span>
                                    </button>
                                )}

                                {editingRegistroIndex !== null && (
                                    <>
                                        <button
                                            type="button"
                                            className="btn btn-outline btn-sm"
                                            onClick={handleCancelEdit}
                                            disabled={isLoading}
                                        >
                                            <span className="text-xs">Cancelar Edição</span>
                                        </button>
                                        <button
                                            type="button"
                                            className="btn btn-primary btn-sm"
                                            onClick={handleAddPayment}
                                            disabled={isLoading}
                                        >
                                            <FaCheck size={12} className="mr-1" />
                                            <span className="text-xs">Atualizar Item</span>
                                        </button>
                                    </>
                                )}

                                <button
                                    type="button"
                                    className="btn btn-outline btn-sm"
                                    onClick={() => onClose()}
                                    disabled={isLoading}
                                >
                                    <span className="text-xs">Cancelar</span>
                                </button>

                                {isEditingAllowed() ? (
                                    <button
                                        type="submit"
                                        className="btn btn-primary btn-sm"
                                        disabled={isLoading || (multipleEntries && registros.length === 0) || editingRegistroIndex !== null}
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
                                        onClick={() => onClose()}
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

            <div className="modal-backdrop" onClick={() => onClose()}></div>
        </dialog>
    );

}





