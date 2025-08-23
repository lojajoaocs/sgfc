import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { toast } from 'react-toastify';
import { FaTimes, FaSave, FaPlus, FaTrash, FaEdit, FaFileUpload, FaFileImage, FaCalculator, FaChevronUp, FaChevronDown } from 'react-icons/fa';
import Loading from '../Loading';
import { formatCurrencyInput, formatDateForBackend, formatDateForDisplay, formatDateForDateInput, formatCurrency } from '../../utils/formattDateCurrency';
import { errorToastObject } from '../../utils/toastObject';
import { useRegistroDespesaPontoExtra } from '../../hooks/useRegistroDespesaPontoExtra';
import ComprovanteModal from './ComprovanteModal';
import { usePermissions } from '../../hooks/usePermissions';

export default function RegistroDespesaPontoExtraModal({
    isOpen,
    onClose,
    registroDespesaPontoExtra,
    multipleEntries: initialMultipleEntries = false,
    initialRegistros = [],
    onSave,
    categoriasDespesa,
    tiposDespesa,
    lojas,
    pontosExtras,
    userId
}) {
    // Add permission check
    const { checkPermission, user } = usePermissions();
    const hasFullAccess = useMemo(() => {
        return checkPermission('ADMIN') || checkPermission('ALL-DESPESAS-PE');
    }, [checkPermission]);

    // Filter available stores based on permissions
    const availableLojas = useMemo(() => {
        if (!lojas) return [];

        if (hasFullAccess) {
            return lojas;
        } else {
            // Filter stores based on user's assigned stores
            const userStoreIds = user?.colaboradores?.map(col => col.loja_id) || [];
            return lojas.filter(loja => userStoreIds.includes(loja.id));
        }
    }, [lojas, hasFullAccess, user]);

    const {
        createRegistroDespesaPontoExtra,
        updateRegistroDespesaPontoExtra,
        createManyRegistrosDespesaPontoExtra,
        useComprovantePontoExtraUrl
    } = useRegistroDespesaPontoExtra();

    const [isLoading, setIsLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [displayValue, setDisplayValue] = useState('');
    const [originalData, setOriginalData] = useState(null);
    const [filteredCategorias, setFilteredCategorias] = useState([]);
    const [multipleEntries, setMultipleEntries] = useState(initialMultipleEntries);
    const [registros, setRegistros] = useState([]);
    const [originalRegistros, setOriginalRegistros] = useState([]);
    const [comprovanteFile, setComprovanteFile] = useState(null);
    const [comprovantePreview, setComprovantePreview] = useState('');
    const [isComprovanteModalOpen, setIsComprovanteModalOpen] = useState(false);
    const [comprovanteUrl, setComprovanteUrl] = useState('');
    const [currentComprovanteId, setCurrentComprovanteId] = useState(null);
    const { data: comprovanteUrlData } = useComprovantePontoExtraUrl(currentComprovanteId);
    const [imageModified, setImageModified] = useState(false);
    const [filteredPontosExtras, setFilteredPontosExtras] = useState([]);
    const [isBreakdownExpanded, setIsBreakdownExpanded] = useState(false);
    const [expandedStoreDetails, setExpandedStoreDetails] = useState({});

    const fileInputRef = useRef(null);

    const getInitialFormState = useCallback(() => ({
        id: '',
        descricao: '',
        valor: 0,
        data: formatDateForDisplay(new Date()),
        tipo_despesa_id: '',
        categoria_despesa_id: '',
        loja_id: '',
        ponto_extra_id: '',
        userId: userId || '',
        comprovante: null
    }), [userId]);

    const [formData, setFormData] = useState(getInitialFormState);

    const totalValue = useMemo(() => {
        if (multipleEntries && registros.length > 0) {
            return registros.reduce((sum, registro) => sum + (parseFloat(registro.valor) || 0), 0);
        }
        return parseFloat(formData.valor) || 0;
    }, [multipleEntries, registros, formData.valor]);

    // Store breakdown calculation for enhanced breakdown view
    const storeBreakdown = useMemo(() => {
        if (!multipleEntries || registros.length === 0) return {};

        const breakdown = {};

        registros.forEach(registro => {
            const loja = availableLojas.find(l => l.id === registro.loja_id);
            const lojaKey = registro.loja_id;
            const dataKey = formatDateForDisplay(registro.data);

            if (!breakdown[lojaKey]) {
                breakdown[lojaKey] = {
                    id: registro.loja_id,
                    nome: loja?.nome || 'Loja não encontrada',
                    total: 0,
                    count: 0,
                    dateBreakdown: {}
                };
            }

            if (!breakdown[lojaKey].dateBreakdown[dataKey]) {
                breakdown[lojaKey].dateBreakdown[dataKey] = {
                    data: dataKey,
                    total: 0,
                    count: 0,
                    registros: []
                };
            }

            const valor = parseFloat(registro.valor) || 0;
            breakdown[lojaKey].total += valor;
            breakdown[lojaKey].count += 1;
            breakdown[lojaKey].dateBreakdown[dataKey].total += valor;
            breakdown[lojaKey].dateBreakdown[dataKey].count += 1;
            breakdown[lojaKey].dateBreakdown[dataKey].registros.push(registro);
        });

        return breakdown;
    }, [multipleEntries, registros, availableLojas]);

    const fetchComprovanteUrl = useCallback((publicId) => {
        if (!publicId) {
            setComprovantePreview('');
            setComprovanteUrl('');
            return;
        }

        // Set the ID to trigger the hook
        setCurrentComprovanteId(publicId);
    }, []);

    useEffect(() => {
        if (formData.tipo_despesa_id && categoriasDespesa) {
            const filtered = categoriasDespesa.filter(
                categoria => categoria.tipo_despesa_id === formData.tipo_despesa_id
            );
            setFilteredCategorias(filtered);

            if (formData.categoria_despesa_id) {
                const categoriaExists = filtered.some(
                    cat => cat.id === formData.categoria_despesa_id
                );

                if (!categoriaExists) {
                    setFormData(prev => ({ ...prev, categoria_despesa_id: '' }));
                }
            }
        } else {
            setFilteredCategorias([]);
        }
    }, [formData.tipo_despesa_id, categoriasDespesa, formData.categoria_despesa_id]);

    useEffect(() => {
        if (isOpen) {
            if (initialMultipleEntries && initialRegistros.length > 0) {
                setMultipleEntries(true);
                setOriginalRegistros(JSON.parse(JSON.stringify(initialRegistros)));
                setRegistros(initialRegistros);

                const initialState = getInitialFormState();
                if (initialRegistros.length > 0) {
                    const firstItem = initialRegistros[0];
                    setFormData({
                        ...initialState,
                        loja_id: firstItem.loja_id || '',
                        tipo_despesa_id: firstItem.tipo_despesa_id || '',
                        categoria_despesa_id: firstItem.categoria_despesa_id || '',
                        ponto_extra_id: firstItem.ponto_extra_id || ''
                    });
                } else {
                    setFormData(initialState);
                }

                setDisplayValue('0,00');
                setOriginalData(null);
                setComprovanteFile(null);
                setComprovantePreview('');
                setComprovanteUrl('');

                // Check if any of the initial registros have comprovantes
                const hasComprovante = initialRegistros.some(reg => reg.comprovante);
                if (hasComprovante) {
                    // Get the first registro with a comprovante
                    const registroWithComprovante = initialRegistros.find(reg => reg.comprovante);
                    if (registroWithComprovante) {
                        fetchComprovanteUrl(registroWithComprovante.comprovante);
                    }
                }
            }
            else if (registroDespesaPontoExtra) {
                const formattedData = {
                    ...registroDespesaPontoExtra,
                    data: registroDespesaPontoExtra.data ? formatDateForDisplay(new Date(registroDespesaPontoExtra.data)) : formatDateForDisplay(new Date())
                };

                setFormData(formattedData);
                setOriginalData(formattedData);
                setImageModified(false);

                if (typeof registroDespesaPontoExtra.valor === 'number') {
                    setFormData(prev => ({ ...prev, valor: registroDespesaPontoExtra.valor }));
                    setDisplayValue(registroDespesaPontoExtra.valor.toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }));
                } else {
                    setFormData(prev => ({ ...prev, valor: 0 }));
                    setDisplayValue('0,00');
                }

                if (registroDespesaPontoExtra.comprovante) {
                    fetchComprovanteUrl(registroDespesaPontoExtra.comprovante);
                } else {
                    setComprovantePreview('');
                    setComprovanteUrl('');
                }

                setMultipleEntries(false);
                setRegistros([]);
            }
            else {
                const initialState = getInitialFormState();
                setFormData(initialState);
                setDisplayValue('0,00');
                setOriginalData(null);
                setMultipleEntries(initialMultipleEntries);
                setRegistros([]);
                setOriginalRegistros([]);
                setComprovanteFile(null);
                setComprovantePreview('');
                setComprovanteUrl('');
            }
        }
    }, [isOpen, registroDespesaPontoExtra, getInitialFormState, initialMultipleEntries, initialRegistros, fetchComprovanteUrl]);

    useEffect(() => {
        if (comprovanteUrlData) {
            setComprovantePreview(comprovanteUrlData);
            setComprovanteUrl(comprovanteUrlData);
        }
    }, [comprovanteUrlData]);

    useEffect(() => {
        if (formData.loja_id && pontosExtras) {
            const filtered = pontosExtras.filter(
                pontoExtra => pontoExtra.loja_id === formData.loja_id
            );
            setFilteredPontosExtras(filtered);

            // If current ponto_extra_id is not in filtered list, reset it
            if (formData.ponto_extra_id) {
                const pontoExtraExists = filtered.some(
                    pontoExtra => pontoExtra.id === formData.ponto_extra_id
                );

                if (!pontoExtraExists) {
                    setFormData(prev => ({ ...prev, ponto_extra_id: '' }));
                }
            }
        } else {
            setFilteredPontosExtras([]);
        }
    }, [formData.loja_id, pontosExtras, formData.ponto_extra_id]);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        if (type === 'checkbox') {
            setFormData(prev => ({ ...prev, [name]: checked }));
        } else if (name === 'valor') {
            if (value === '') {
                setDisplayValue('');
                setFormData(prev => ({ ...prev, valor: 0 }));
            } else {
                if (/^[0-9.,]*$/.test(value)) {
                    const cleanValue = value.replace(/\./g, '').replace(',', '');
                    const formattedValue = formatCurrencyInput(cleanValue);
                    setDisplayValue(formattedValue);
                    const numericValue = parseFloat(formattedValue.replace(/\./g, '').replace(',', '.')) || 0;
                    setFormData(prev => ({ ...prev, valor: numericValue }));
                }
            }
        } else if (name === 'data' && type === 'date') {
            if (value) {
                const [year, month, day] = value.split('-');
                const formattedDate = `${day}-${month}-${year}`;
                setFormData(prev => ({ ...prev, [name]: formattedDate }));
            } else {
                setFormData(prev => ({ ...prev, [name]: '' }));
            }
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }

        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: null }));
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            toast.error('Por favor, selecione apenas arquivos de imagem', errorToastObject);
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            toast.error('O arquivo deve ter no máximo 5MB', errorToastObject);
            return;
        }

        setComprovanteFile(file);
        setComprovantePreview(URL.createObjectURL(file));

        // Only set imageModified to true if we're editing an existing record
        if (formData.id) {
            setImageModified(true);
        }

        const reader = new FileReader();
        reader.onloadend = () => {
            setComprovantePreview(reader.result);
        };
        reader.readAsDataURL(file);
    };

    const handleRemoveFile = () => {
        setComprovanteFile(null);
        setComprovantePreview('');
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
        if (formData.id && comprovanteUrl) {
            setImageModified(true);
        }
    };

    const handleBrowseClick = () => {
        if (fileInputRef.current) {
            fileInputRef.current.click();
        }
    };

    const handleViewComprovante = () => {
        if (comprovantePreview || comprovanteUrl) {
            setIsComprovanteModalOpen(true);
        }
    };

    const handleCurrencyBlur = () => {
        if (displayValue) {
            const numericValue = parseFloat(displayValue.replace(/\./g, '').replace(',', '.')) || 0;
            const formatted = numericValue.toLocaleString('pt-BR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });
            setDisplayValue(formatted);
            setFormData(prev => ({ ...prev, valor: numericValue }));
        } else {
            setDisplayValue('0,00');
            setFormData(prev => ({ ...prev, valor: 0 }));
        }
    };

    const validateForm = () => {
        const newErrors = {};

        if (!formData.descricao.trim()) {
            newErrors.descricao = 'Descrição é obrigatória';
        }

        if (!formData.tipo_despesa_id) {
            newErrors.tipo_despesa_id = 'Tipo de despesa é obrigatório';
        }

        if (!formData.categoria_despesa_id) {
            newErrors.categoria_despesa_id = 'Categoria de despesa é obrigatória';
        }

        if (!formData.loja_id) {
            newErrors.loja_id = 'Loja é obrigatória';
        }

        if (!formData.ponto_extra_id) {
            newErrors.ponto_extra_id = 'Ponto Extra é obrigatório';
        }

        if (isNaN(parseFloat(formData.valor)) || parseFloat(formData.valor) <= 0) {
            newErrors.valor = 'Valor deve ser maior que zero';
        }

        if (!formData.data) {
            newErrors.data = 'Data é obrigatória';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleEditListItem = (index) => {
        const registro = registros[index];
        if (!registro) {
            console.error('No registro found at index:', index);
            return;
        }

        // Set form data with all necessary fields
        setFormData({
            ...registro,
            id: registro.id || '',
            tipo_despesa_id: registro.tipo_despesa_id,
            categoria_despesa_id: registro.categoria_despesa_id,
            loja_id: registro.loja_id,
            ponto_extra_id: registro.ponto_extra_id
        });

        // Set display value using the displayValue property if available
        setDisplayValue(registro.displayValue || (typeof registro.valor === 'number'
            ? registro.valor.toLocaleString('pt-BR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            })
            : '0,00')
        );

        // Handle comprovante if present
        if (registro.comprovanteFile) {
            // If it's a new file that hasn't been uploaded yet
            setComprovanteFile(registro.comprovanteFile);
            setComprovantePreview(registro.comprovantePreview);
            setComprovanteUrl('');
        } else if (registro.comprovante) {
            // If it's an existing comprovante from the database
            fetchComprovanteUrl(registro.comprovante);
            setComprovanteFile(null);
        } else {
            setComprovantePreview('');
            setComprovanteUrl('');
            setComprovanteFile(null);
        }

        // Remove from registros
        removeFromRegistros(index);

        // Scroll to the form for better UX
        setTimeout(() => {
            const formElement = document.querySelector('form');
            if (formElement) {
                formElement.scrollIntoView({ behavior: 'smooth' });
            }
        }, 100);
    };

    const removeFromRegistros = (index) => {
        setRegistros(prev => prev.filter((_, i) => i !== index));
    };

    const addToRegistros = () => {
        if (!validateForm()) return;

        const newRegistro = {
            ...formData,
            id: formData.id || '',
            data: formData.data,
            valor: formData.valor,
            displayValue: displayValue,
            userId: userId || formData.userId,
            // Store the actual file object and its preview
            comprovanteFile: comprovanteFile,
            comprovantePreview: comprovantePreview || comprovanteUrl
        };

        setRegistros(prev => [...prev, newRegistro]);

        // Reset form but keep loja, ponto extra, tipo and categoria
        const initialState = getInitialFormState();
        setFormData({
            ...initialState,
            loja_id: formData.loja_id,
            ponto_extra_id: formData.ponto_extra_id,
            tipo_despesa_id: formData.tipo_despesa_id,
            categoria_despesa_id: formData.categoria_despesa_id
        });

        setDisplayValue('0,00');
        setComprovanteFile(null);
        setComprovantePreview('');
        setComprovanteUrl('');

        // Clear file input
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }

        toast.success('Registro adicionado à lista');
    };

    // Check if records have changed
    const hasRecordChanged = (current, original) => {
        if (!original) return true;

        if (current.descricao !== original.descricao) return true;
        if (current.loja_id !== original.loja_id) return true;
        if (current.ponto_extra_id !== original.ponto_extra_id) return true;
        if (current.tipo_despesa_id !== original.tipo_despesa_id) return true;
        if (current.categoria_despesa_id !== original.categoria_despesa_id) return true;

        const currentDate = formatDateForBackend(current.data);
        const originalDate = original.data ? formatDateForBackend(original.data) : '';
        if (currentDate !== originalDate) return true;

        const currentValor = typeof current.valor === 'string'
            ? parseFloat(current.valor.replace(/\./g, '').replace(',', '.'))
            : current.valor;
        const originalValor = typeof original.valor === 'string'
            ? parseFloat(original.valor.replace(/\./g, '').replace(',', '.'))
            : original.valor;

        if (Math.abs(currentValor - originalValor) > 0.01) return true;

        if (comprovanteFile) return true;

        return false;
    };

    const haveRegistrosChanged = () => {
        if (registros.length !== originalRegistros.length) return true;

        for (let i = 0; i < registros.length; i++) {
            const current = registros[i];
            const original = originalRegistros.find(r => r.id === current.id);

            if (!original || hasRecordChanged(current, original)) return true;
        }

        return false;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            // Check if there are changes before saving
            if (!multipleEntries && !hasRecordChanged(formData, originalData)) {
                toast.info('Nenhuma alteração detectada');
                onClose();
                return;
            }

            if (multipleEntries && !haveRegistrosChanged()) {
                toast.info('Nenhuma alteração detectada');
                onClose();
                return;
            }

            setIsLoading(true);

            if (multipleEntries) {
                if (registros.length === 0) {
                    toast.error('Adicione pelo menos um registro');
                    setIsLoading(false);
                    return;
                }

                // Check if any registro has a file
                const hasFiles = registros.some(r => r.comprovanteFile);

                if (hasFiles) {
                    // Show a progress toast for better UX
                    const progressToastId = toast.info('Iniciando upload de registros com comprovantes...', {
                        autoClose: false,
                        closeButton: false
                    });

                    // Process each registro individually
                    let successCount = 0;
                    let errorCount = 0;

                    for (let i = 0; i < registros.length; i++) {
                        const registro = registros[i];

                        try {
                            // Update progress toast
                            toast.update(progressToastId, {
                                render: `Processando registro ${i + 1} de ${registros.length}...`,
                                autoClose: false
                            });

                            if (registro.comprovanteFile) {
                                // Create FormData for this registro
                                const formDataToSubmit = new FormData();

                                // Append all form fields to the FormData
                                Object.keys(registro).forEach(key => {
                                    if (key === 'data') {
                                        formDataToSubmit.append(key, formatDateForBackend(registro[key]));
                                    } else if (key !== 'comprovanteFile' && key !== 'comprovantePreview' && key !== 'displayValue') {
                                        formDataToSubmit.append(key, registro[key]);
                                    }
                                });

                                // Append the file
                                formDataToSubmit.append('comprovante', registro.comprovanteFile);

                                // Use the single record creation endpoint
                                await createRegistroDespesaPontoExtra(formDataToSubmit);
                            } else {
                                // For registros without files, use the regular create endpoint
                                const formattedRegistro = {
                                    ...registro,
                                    data: formatDateForBackend(registro.data),
                                    userId: userId || registro.userId
                                };

                                // Remove unnecessary properties
                                delete formattedRegistro.comprovantePreview;
                                delete formattedRegistro.displayValue;
                                delete formattedRegistro.comprovanteFile;

                                await createRegistroDespesaPontoExtra(formattedRegistro);
                            }

                            successCount++;
                        } catch (error) {
                            console.error(`Error processing registro ${i + 1}:`, error);
                            errorCount++;
                        }
                    }

                    // Close the progress toast
                    toast.dismiss(progressToastId);

                    // Show final result toast
                    if (errorCount === 0) {
                        toast.success(`${successCount} registros de despesa criados com sucesso!`);
                    } else {
                        toast.warning(`${successCount} registros criados com sucesso, ${errorCount} falhas. Verifique o console para detalhes.`);
                    }
                } else {
                    // No files - use the existing batch creation
                    const formattedRegistros = registros.map(registro => {
                        // Create a new object without the properties we want to exclude
                        const formattedRegistro = { ...registro };

                        // Delete the properties we don't want to send to the API
                        delete formattedRegistro.comprovantePreview;
                        delete formattedRegistro.displayValue;
                        delete formattedRegistro.comprovanteFile;

                        // Format the data field
                        formattedRegistro.data = formatDateForBackend(registro.data);

                        // Ensure userId is set
                        formattedRegistro.userId = userId || registro.userId || '';

                        return formattedRegistro;
                    });

                    await createManyRegistrosDespesaPontoExtra(formattedRegistros);
                    toast.success('Registros de despesa criados com sucesso');
                }

                onSave && onSave();
                onClose();
            } else {
                if (!validateForm()) {
                    setIsLoading(false);
                    return;
                }

                // Create a FormData object for file upload
                const formDataToSubmit = new FormData();

                // Append all form fields to the FormData
                Object.keys(formData).forEach(key => {
                    if (key === 'data') {
                        formDataToSubmit.append(key, formatDateForBackend(formData[key]));
                    } else if (key !== 'comprovante') {
                        formDataToSubmit.append(key, formData[key]);
                    }
                });

                // Append the file if it exists
                if (comprovanteFile) {
                    formDataToSubmit.append('comprovante', comprovanteFile);
                }

                if (formData.id) {
                    // Update existing record
                    await updateRegistroDespesaPontoExtra(formDataToSubmit);
                    toast.success('Registro de despesa atualizado com sucesso');
                } else {
                    // Create new record
                    await createRegistroDespesaPontoExtra(formDataToSubmit);
                    toast.success('Registro de despesa criado com sucesso');
                }

                onSave && onSave();
                onClose();
            }
        } catch (error) {
            console.error('Error saving registro despesa:', error);
            toast.error('Erro ao salvar registro de despesa: ' + (error.response?.data?.error || error.message));
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <dialog open={isOpen} className="modal modal-bottom sm:modal-middle">
            <div className="modal-box max-w-sm p-3 bg-base-100 rounded-lg shadow-xl">
                <div className="flex justify-between items-center border-b border-base-200 pb-2">
                    <h3 className="text-lg font-bold text-base-content">
                        {multipleEntries
                            ? 'Nova Despesa de Ponto Extra'
                            : (formData.id
                                ? 'Editar Despesa de Ponto Extra'
                                : 'Nova Despesa de Ponto Extra')}
                    </h3>
                    <button
                        onClick={onClose}
                        className="btn btn-circle btn-ghost btn-xs"
                        type="button"
                    >
                        <FaTimes className="w-4 h-4" />
                    </button>
                </div>

                {isLoading ? (
                    <div className="flex justify-center items-center h-40">
                        <Loading />
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="mt-3 space-y-2">
                        {/* Multiple entries toggle */}
                        {!formData.id && (
                            <div className="form-control">
                                <label className="label cursor-pointer justify-start gap-2 py-1">
                                    <span className="label-text text-xs">Múltiplos lançamentos</span>
                                    <input
                                        type="checkbox"
                                        checked={multipleEntries}
                                        onChange={() => setMultipleEntries(!multipleEntries)}
                                        className="checkbox checkbox-primary checkbox-xs"
                                    />
                                </label>
                            </div>
                        )}

                        {/* Multiple entries list */}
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
                                                <th className="text-xs">Data</th>
                                                <th className="text-xs">Loja/PE</th>
                                                <th className="text-xs">Ações</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {registros.map((registro, index) => {
                                                // Find the loja and ponto extra names
                                                const lojaNome = availableLojas.find(l => l.id === registro.loja_id)?.nome || '';
                                                const pontoExtraNome = pontosExtras.find(pe => pe.id === registro.ponto_extra_id)?.nome || '';

                                                return (
                                                    <tr
                                                        key={registro.id || index}
                                                        className="text-xs hover:bg-base-200 cursor-pointer transition-colors duration-150"
                                                        onDoubleClick={() => handleEditListItem(index)}
                                                        title="Duplo clique para editar"
                                                    >
                                                        <td className="relative group">
                                                            {registro.descricao}
                                                            {(registro.comprovanteFile || registro.comprovante) && (
                                                                <>
                                                                    <span className="badge badge-xs badge-success ml-1">
                                                                        <FaFileImage size={8} className="mr-1" />
                                                                        Comprovante
                                                                    </span>

                                                                    {/* Fixed image preview on hover */}
                                                                    <div className="fixed group-hover:block hidden z-[9999] top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 p-2 bg-base-100 shadow-xl rounded-md border-2 border-primary">
                                                                        <div className="relative">
                                                                            <img
                                                                                src={registro.comprovantePreview || comprovanteUrl}
                                                                                alt="Comprovante"
                                                                                className="max-w-xs max-h-96 object-contain"
                                                                                onError={(e) => {
                                                                                    e.target.onerror = null;
                                                                                    e.target.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'%3E%3Cpath fill='%23ccc' d='M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-1 16H6c-.55 0-1-.45-1-1V6c0-.55.45-1 1-1h12c.55 0 1 .45 1 1v12c0 .55-.45 1-1 1zm-4.44-6.44l-2.35 3.02-1.56-1.88c-.2-.25-.58-.24-.78.01l-1.74 2.23c-.2.25-.02.61.29.61h8.98c.28 0 .48-.34.28-.59l-2.55-3.21c-.19-.24-.55-.24-.75-.02z'/%3E%3C/svg%3E";
                                                                                }}
                                                                            />
                                                                            <button
                                                                                className="absolute top-1 right-1 btn btn-circle btn-xs btn-error"
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    const previewDiv = e.target.closest('div.fixed');
                                                                                    if (previewDiv) previewDiv.style.display = 'none';
                                                                                }}
                                                                            >
                                                                                <FaTimes size={8} />
                                                                            </button>
                                                                        </div>
                                                                    </div>
                                                                </>
                                                            )}
                                                        </td>
                                                        <td>R$ {registro.displayValue || formatCurrency(registro.valor)}</td>
                                                        <td>
                                                            {categoriasDespesa?.find(cat => cat.id === registro.categoria_despesa_id) ? (
                                                                <span>{categoriasDespesa.find(cat => cat.id === registro.categoria_despesa_id).nome}</span>
                                                            ) : tiposDespesa?.find(tipo => tipo.id === registro.tipo_despesa_id) && (
                                                                <span>{tiposDespesa.find(tipo => tipo.id === registro.tipo_despesa_id).nome}</span>
                                                            )}
                                                        </td>
                                                        <td>{formatDateForDisplay(registro.data)}</td>
                                                        <td>
                                                            <div className="flex flex-col">
                                                                <span className="text-xs text-gray-500">{lojaNome}</span>
                                                                <span className="text-xs text-gray-500">{pontoExtraNome}</span>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="flex gap-1">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleEditListItem(index)}
                                                                    className="btn btn-xs btn-ghost p-1 h-6 min-h-0"
                                                                    title="Editar"
                                                                >
                                                                    <FaEdit size={10} />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => removeFromRegistros(index)}
                                                                    className="btn btn-xs btn-error btn-outline p-1 h-6 min-h-0"
                                                                    title="Remover"
                                                                >
                                                                    <FaTrash size={10} />
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}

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

                                            <div className="flex items-center gap-1">
                                                <span className="text-xs">Total:</span>
                                                <span className="text-sm font-bold text-error">{formatCurrency(totalValue)}</span>
                                            </div>

                                            {/* Expandable Store and Date Breakdown */}
                                            {isBreakdownExpanded && Object.keys(storeBreakdown).length > 0 && (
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
                                                                            {store.nome} ({store.count} registros)
                                                                        </span>
                                                                        <div className="flex items-center gap-2">
                                                                            <span className="text-xs font-bold">
                                                                                {formatCurrency(store.total)}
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
                                                                                            {dateGroup.data} ({dateGroup.count})
                                                                                        </span>
                                                                                        <span className="text-xs font-bold">
                                                                                            {formatCurrency(dateGroup.total)}
                                                                                        </span>
                                                                                    </div>
                                                                                    <div className="ml-1 space-y-0">
                                                                                        {dateGroup.registros.map((registro, idx) => {
                                                                                            const categoria = categoriasDespesa?.find(cat => cat.id === registro.categoria_despesa_id);
                                                                                            const tipo = tiposDespesa?.find(tipo => tipo.id === registro.tipo_despesa_id);
                                                                                            return (
                                                                                                <div key={idx} className="text-xs flex justify-between opacity-80">
                                                                                                    <span className="truncate">
                                                                                                        • {formatCurrency(registro.valor)} - {categoria?.nome || tipo?.nome || 'N/A'}
                                                                                                    </span>
                                                                                                </div>
                                                                                            );
                                                                                        })}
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

                        {/* Loja and Ponto Extra */}
                        <div className="grid grid-cols-2 gap-2">
                            {/* Loja */}
                            <div className="form-control">
                                <label className="label py-1">
                                    <span className="label-text text-xs">Loja*</span>
                                </label>
                                <select
                                    name="loja_id"
                                    value={formData.loja_id}
                                    onChange={handleChange}
                                    className={`select select-bordered select-sm w-full text-xs ${errors.loja_id ? 'select-error' : ''}`}
                                    disabled={formData.id}
                                >
                                    <option value="">Selecione</option>
                                    {availableLojas.map(loja => (
                                        <option key={loja.id} value={loja.id}>
                                            {loja.nome}
                                        </option>
                                    ))}
                                </select>
                                {errors.loja_id && (
                                    <label className="label py-0">
                                        <span className="label-text-alt text-error text-xs">{errors.loja_id}</span>
                                    </label>
                                )}
                            </div>

                            {/* Ponto Extra */}
                            <div className="form-control">
                                <label className="label py-1">
                                    <span className="label-text text-xs">Ponto Extra*</span>
                                </label>
                                <select
                                    name="ponto_extra_id"
                                    value={formData.ponto_extra_id}
                                    onChange={handleChange}
                                    className={`select select-bordered select-sm w-full text-xs ${errors.ponto_extra_id ? 'select-error' : ''}`}
                                    disabled={!formData.loja_id || formData.id}
                                >
                                    <option value="">Selecione</option>
                                    {filteredPontosExtras.map(pontoExtra => (
                                        <option key={pontoExtra.id} value={pontoExtra.id}>
                                            {pontoExtra.nome}
                                        </option>
                                    ))}
                                </select>
                                {errors.ponto_extra_id && (
                                    <label className="label py-0">
                                        <span className="label-text-alt text-error text-xs">{errors.ponto_extra_id}</span>
                                    </label>
                                )}
                            </div>
                        </div>

                        {/* Descrição and Comprovante - Combined in one row */}
                        <div className="form-control mt-2">
                            <label className="label py-1">
                                <span className="label-text text-xs">Descrição*</span>
                            </label>

                            <div className="flex gap-2">
                                {/* Textarea for description - smaller size */}
                                <textarea
                                    name="descricao"
                                    value={formData.descricao}
                                    onChange={handleChange}
                                    className={`textarea textarea-bordered textarea-xs w-full ${errors.descricao ? 'textarea-error' : ''}`}
                                    placeholder="Descrição da despesa"
                                    rows="1"
                                    style={{
                                        minHeight: '30px',  // Force a smaller minimum height
                                        height: '50px',     // Set explicit height
                                        resize: 'none'      // Prevent resizing
                                    }}
                                ></textarea>


                                {/* Comprovante controls on the same row as textarea */}
                                <div className="flex flex-col justify-center gap-1">
                                    {/* Show indicator if image exists */}
                                    {(comprovantePreview || comprovanteUrl) && (
                                        <span className={`badge badge-xs ${formData.id && imageModified ? 'badge-warning' : 'badge-success'}`}>
                                            <FaFileImage size={8} className="mr-1" />
                                            {formData.id && imageModified ? 'Imagem modificada' : 'Anexado'}
                                        </span>
                                    )}

                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        onChange={handleFileChange}
                                        className="hidden"
                                        accept="image/*"
                                    />

                                    <div className="flex gap-1">
                                        <div className="tooltip tooltip-left" data-tip="Adicionar comprovante">
                                            <button
                                                type="button"
                                                onClick={handleBrowseClick}
                                                className="btn btn-xs btn-outline w-24" // Made wider
                                            >
                                                <FaFileUpload size={10} className="mr-1" />
                                                Selecionar
                                            </button>
                                        </div>

                                        {(comprovantePreview || comprovanteUrl) && (
                                            <>
                                                <div className="tooltip tooltip-left" data-tip="Visualizar comprovante">
                                                    <button
                                                        type="button"
                                                        onClick={handleViewComprovante}
                                                        className="btn btn-xs btn-info"
                                                    >
                                                        <FaFileImage size={10} />
                                                    </button>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={handleRemoveFile}
                                                    className="btn btn-xs btn-error"
                                                >
                                                    <FaTrash size={10} />
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {errors.descricao && (
                                <label className="label py-0">
                                    <span className="label-text-alt text-error text-xs">{errors.descricao}</span>
                                </label>
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            {/* Valor */}
                            <div className="form-control">
                                <label className="label py-1">
                                    <span className="label-text text-xs">Valor*</span>
                                </label>
                                <div className="relative">
                                    <span className="absolute left-2 top-1/2 transform -translate-y-1/2 text-xs">R$</span>
                                    <input
                                        type="text"
                                        name="valor"
                                        value={displayValue}
                                        onChange={handleChange}
                                        onBlur={handleCurrencyBlur}
                                        className={`input input-bordered input-sm w-full pl-7 ${errors.valor ? 'input-error' : ''}`}
                                        placeholder="0,00"
                                    />
                                </div>
                                {errors.valor && (
                                    <label className="label py-0">
                                        <span className="label-text-alt text-error text-xs">{errors.valor}</span>
                                    </label>
                                )}
                            </div>

                            {/* Data */}
                            <div className="form-control">
                                <label className="label py-1">
                                    <span className="label-text text-xs">Data*</span>
                                </label>
                                <input
                                    type="date"
                                    name="data"
                                    value={formatDateForDateInput(formData.data)}
                                    onChange={handleChange}
                                    className={`input input-bordered input-sm w-full ${errors.data ? 'input-error' : ''}`}
                                />
                                {errors.data && (
                                    <label className="label py-0">
                                        <span className="label-text-alt text-error text-xs">{errors.data}</span>
                                    </label>
                                )}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            {/* Tipo de Despesa */}
                            <div className="form-control">
                                <label className="label py-1">
                                    <span className="label-text text-xs">Tipo*</span>
                                </label>
                                <select
                                    name="tipo_despesa_id"
                                    value={formData.tipo_despesa_id}
                                    onChange={handleChange}
                                    className={`select select-bordered select-sm w-full text-xs ${errors.tipo_despesa_id ? 'select-error' : ''}`}
                                    disabled={formData.id}
                                >
                                    <option value="">Selecione</option>
                                    {tiposDespesa?.map(tipo => (
                                        <option key={tipo.id} value={tipo.id}>
                                            {tipo.nome}
                                        </option>
                                    ))}
                                </select>
                                {errors.tipo_despesa_id && (
                                    <label className="label py-0">
                                        <span className="label-text-alt text-error text-xs">{errors.tipo_despesa_id}</span>
                                    </label>
                                )}
                            </div>

                            {/* Categoria */}
                            <div className="form-control">
                                <label className="label py-1">
                                    <span className="label-text text-xs">Categoria*</span>
                                </label>
                                <select
                                    name="categoria_despesa_id"
                                    value={formData.categoria_despesa_id}
                                    onChange={handleChange}
                                    className={`select select-bordered select-sm w-full text-xs ${errors.categoria_despesa_id ? 'select-error' : ''}`}
                                    disabled={!formData.tipo_despesa_id || formData.id}
                                >
                                    <option value="">Selecione</option>
                                    {filteredCategorias.map(categoria => (
                                        <option key={categoria.id} value={categoria.id}>
                                            {categoria.nome}
                                        </option>
                                    ))}
                                </select>
                                {errors.categoria_despesa_id && (
                                    <label className="label py-0">
                                        <span className="label-text-alt text-error text-xs">{errors.categoria_despesa_id}</span>
                                    </label>
                                )}
                            </div>
                        </div>

                        {/* Alert for selected comprovante */}
                        {multipleEntries && comprovanteFile && (
                            <div className="alert alert-info p-2 mt-2">
                                <FaFileImage size={10} className="mr-1" />
                                <span className="text-xs">Comprovante selecionado. Clique em "Adicionar à Lista" para incluir este registro.</span>
                            </div>
                        )}

                        {/* Action buttons */}
                        <div className="flex justify-between mt-4">
                            {multipleEntries && (
                                <button
                                    type="button"
                                    onClick={addToRegistros}
                                    className="btn btn-sm btn-primary"
                                >
                                    <FaPlus className="mr-1" size={12} />
                                    Adicionar à Lista
                                </button>
                            )}

                            <div className={`flex gap-2 ${multipleEntries ? 'ml-auto' : ''}`}>
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="btn btn-sm btn-outline"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    className="btn btn-sm btn-success"
                                    disabled={multipleEntries && registros.length === 0}
                                >
                                    <FaSave className="mr-1" size={12} />
                                    Salvar
                                </button>
                            </div>
                        </div>
                    </form>
                )}
            </div>

            {/* Comprovante Modal */}
            {isComprovanteModalOpen && (
                <ComprovanteModal
                    isOpen={isComprovanteModalOpen}
                    onClose={() => setIsComprovanteModalOpen(false)}
                    imageUrl={comprovantePreview || comprovanteUrl}
                    title="Comprovante"
                />
            )}

            <form method="dialog" className="modal-backdrop">
                <button onClick={onClose}>close</button>
            </form>
        </dialog>
    );
}

