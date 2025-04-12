import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { toast } from 'react-toastify';
import { FaTimes, FaSave, FaPlus, FaTrash, FaEdit, FaFileUpload, FaFileImage, FaCalculator } from 'react-icons/fa';
import Loading from '../Loading';
import { formatCurrencyInput, formatDateForBackend, formatDateForDisplay, formatDateForDateInput, formatCurrency } from '../../utils/formattDateCurrency';
import { errorToastObject } from '../../utils/toastObject';
import { useRegistroDespesaVendaCorporativa } from '../../hooks/useRegistroDespesaVendaCorporativa';
import { haveDespesaRecordsChanged } from '../../utils/recordComparison';
import ComprovanteModal from './ComprovanteModal';

export default function RegistroDespesaVendaCorporativaModal({
    isOpen,
    onClose,
    registroDespesaVendaCorporativa,
    multipleEntries: initialMultipleEntries = false,
    initialRegistros = [],
    onSave,
    categoriasDespesa,
    tiposDespesa,
    lojas,
    vendasCorporativas,
    userId
}) {
    const {
        createRegistroDespesaVendaCorporativa,
        updateRegistroDespesaVendaCorporativa,
        createManyRegistrosDespesaVendaCorporativa,
        useComprovanteVendaCorporativaUrl
    } = useRegistroDespesaVendaCorporativa();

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
    const { data: comprovanteUrlData } = useComprovanteVendaCorporativaUrl(currentComprovanteId);

    const fileInputRef = useRef(null);

    const getInitialFormState = useCallback(() => ({
        id: '',
        descricao: '',
        valor: 0,
        data: formatDateForDisplay(new Date()),
        tipo_despesa_id: '',
        categoria_despesa_id: '',
        loja_id: '',
        venda_corporativa_id: '',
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
                        venda_corporativa_id: firstItem.venda_corporativa_id || ''
                    });
                } else {
                    setFormData(initialState);
                }

                setDisplayValue('0,00');
                setOriginalData(null);
                setComprovanteFile(null);
                setComprovantePreview('');
            }
            else if (registroDespesaVendaCorporativa) {
                const formattedData = {
                    ...registroDespesaVendaCorporativa,
                    data: registroDespesaVendaCorporativa.data ? formatDateForDisplay(new Date(registroDespesaVendaCorporativa.data)) : formatDateForDisplay(new Date())
                };

                setFormData(formattedData);
                setOriginalData(formattedData);

                if (typeof registroDespesaVendaCorporativa.valor === 'number') {
                    setFormData(prev => ({ ...prev, valor: registroDespesaVendaCorporativa.valor }));
                    setDisplayValue(registroDespesaVendaCorporativa.valor.toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }));
                } else {
                    setFormData(prev => ({ ...prev, valor: 0 }));
                    setDisplayValue('0,00');
                }

                if (registroDespesaVendaCorporativa.comprovante) {
                    fetchComprovanteUrl(registroDespesaVendaCorporativa.comprovante);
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
    }, [isOpen, registroDespesaVendaCorporativa, getInitialFormState, initialMultipleEntries, initialRegistros]);

    useEffect(() => {
        if (comprovanteUrlData) {
            setComprovantePreview(comprovanteUrlData);
            setComprovanteUrl(comprovanteUrlData);
        }
    }, [comprovanteUrlData]);

    const fetchComprovanteUrl = (publicId) => {
        if (!publicId) {
            setComprovantePreview('');
            setComprovanteUrl('');
            return;
        }

        // Set the ID to trigger the hook
        setCurrentComprovanteId(publicId);
    };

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

        if (!formData.venda_corporativa_id) {
            newErrors.venda_corporativa_id = 'Venda Corporativa é obrigatória';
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

        setFormData({
            ...registro,
            tipo_despesa_id: registro.tipo_despesa_id,
            categoria_despesa_id: registro.categoria_despesa_id,
            loja_id: registro.loja_id,
            venda_corporativa_id: registro.venda_corporativa_id
        });

        setDisplayValue(registro.displayValue ||
            registro.valor.toLocaleString('pt-BR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            })
        );

        removeFromRegistros(index);

        // Scroll to the form
        setTimeout(() => {
            document.querySelector('form').scrollIntoView({ behavior: 'smooth' });
        }, 100);
    };

    const addToRegistros = () => {
        if (!validateForm()) {
            return;
        }

        const newRegistro = {
            ...formData,
            data: formData.data,
            valor: formData.valor,
            displayValue: displayValue,
            userId: userId || formData.userId,
            comprovante: comprovanteFile ? true : (comprovanteUrl ? comprovanteUrl : null)
        };

        setRegistros(prev => [...prev, newRegistro]);

        const initialState = getInitialFormState();
        setFormData({
            ...initialState,
            loja_id: formData.loja_id,
            tipo_despesa_id: formData.tipo_despesa_id,
            categoria_despesa_id: formData.categoria_despesa_id,
            venda_corporativa_id: formData.venda_corporativa_id
        });
        setDisplayValue('0,00');
        setComprovanteFile(null);
        setComprovantePreview('');

        toast.success('Registro adicionado à lista');
    };

    const removeFromRegistros = (index) => {
        setRegistros(prev => prev.filter((_, i) => i !== index));
    };

    const hasUnsavedChanges = () => {
        // For multiple entries mode
        if (multipleEntries && registros.length > 0) {
            // If we have no original registros but have current ones, there are changes
            if (originalRegistros.length === 0) {
                return true;
            }

            // If the count is different, there are changes
            if (registros.length !== originalRegistros.length) {
                return true;
            }

            try {
                // Create a deep copy of both arrays for comparison
                // and normalize the data formats to ensure consistent comparison
                const normalizedOriginal = originalRegistros.map(record => {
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
                        tipo_despesa_id: record.tipo_despesa_id || record.tipoDespesa?.id || '',
                        categoria_despesa_id: record.categoria_despesa_id || record.categoriaDespesa?.id || '',
                        loja_id: record.loja_id || record.loja?.id || '',
                        venda_corporativa_id: record.venda_corporativa_id || record.vendaCorporativa?.id || ''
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
                        tipo_despesa_id: record.tipo_despesa_id || record.tipoDespesa?.id || '',
                        categoria_despesa_id: record.categoria_despesa_id || record.categoriaDespesa?.id || '',
                        loja_id: record.loja_id || record.loja?.id || '',
                        venda_corporativa_id: record.venda_corporativa_id || record.vendaCorporativa?.id || ''
                    };
                });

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
            // For single record mode, use the existing haveDespesaRecordsChanged utility
            const hasChanges = haveDespesaRecordsChanged(formData, originalData) || comprovanteFile !== null;
            return hasChanges;
        }

        // For new entries, check if user has entered anything
        const hasEnteredData = formData.descricao !== '' ||
            formData.valor !== 0 ||
            formData.categoria_despesa_id !== '' ||
            formData.tipo_despesa_id !== '' ||
            formData.venda_corporativa_id !== '' ||
            comprovanteFile !== null;

        return hasEnteredData;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (multipleEntries && registros.length > 0) {
            setIsLoading(true);
            try {
                const recordsToUpdate = [];
                const recordsToCreate = [];

                for (const registro of registros) {
                    if (registro.id && !registro.id.toString().startsWith('temp-')) {
                        const originalRecord = originalRegistros.find(r => r.id === registro.id);

                        if (originalRecord && haveDespesaRecordsChanged(registro, originalRecord)) {
                            const cleanRegistro = { ...registro };
                            delete cleanRegistro.displayValue;

                            recordsToUpdate.push({
                                ...cleanRegistro,
                                data: formatDateForBackend(registro.data),
                                valor: registro.valor,
                                userId: userId || registro.userId,
                                loja_id: registro.loja_id,
                                categoria_despesa_id: registro.categoria_despesa_id,
                                tipo_despesa_id: registro.tipo_despesa_id,
                                venda_corporativa_id: registro.venda_corporativa_id
                            });
                        }
                    } else {
                        const cleanRegistro = { ...registro };
                        delete cleanRegistro.displayValue;

                        recordsToCreate.push({
                            ...cleanRegistro,
                            data: formatDateForBackend(registro.data),
                            valor: registro.valor,
                            userId: userId || registro.userId || '',
                            loja_id: registro.loja_id,
                            categoria_despesa_id: registro.categoria_despesa_id,
                            tipo_despesa_id: registro.tipo_despesa_id,
                            venda_corporativa_id: registro.venda_corporativa_id
                        });
                    }
                }

                if (recordsToUpdate.length > 0) {
                    for (const record of recordsToUpdate) {
                        await updateRegistroDespesaVendaCorporativa(record);
                    }
                    toast.success(`${recordsToUpdate.length} registros atualizados com sucesso!`);
                }

                if (recordsToCreate.length > 0) {
                    const recordsWithUserId = recordsToCreate.map(record => ({
                        ...record,
                        userId: userId || record.userId || '' // Ensure userId is always included
                    }));

                    await createManyRegistrosDespesaVendaCorporativa({ registros: recordsWithUserId });
                    toast.success(`${recordsToCreate.length} novos registros criados com sucesso!`);
                }

                if (recordsToUpdate.length === 0 && recordsToCreate.length === 0) {
                    toast.info('Nenhuma alteração detectada nos registros');
                }

                if (onSave) onSave();
                onClose();
            } catch (error) {
                console.error('Failed to save batch registro despesa venda corporativa:', error);
                toast.error(error.response?.data?.message || 'Falha ao salvar registros de despesa', errorToastObject);
            } finally {
                setIsLoading(false);
            }
            return;
        }

        if (!validateForm()) {
            return;
        }

        if (originalData && !haveDespesaRecordsChanged(formData, originalData) && !comprovanteFile) {
            toast.info('Nenhuma alteração detectada');
            onClose();
            return;
        }

        setIsLoading(true);

        try {
            const formDataToSubmit = new FormData();

            Object.keys(formData).forEach(key => {
                if (key === 'data') {
                    formDataToSubmit.append(key, formatDateForBackend(formData[key]));
                } else if (key !== 'comprovante') {
                    formDataToSubmit.append(key, formData[key]);
                }
            });

            if (comprovanteFile) {
                formDataToSubmit.append('comprovante', comprovanteFile);
            }

            if (formData.id) {
                await updateRegistroDespesaVendaCorporativa(formDataToSubmit);
                toast.success('Registro de despesa de venda corporativa atualizado com sucesso!');
            } else {
                await createRegistroDespesaVendaCorporativa(formDataToSubmit);
                toast.success('Registro de despesa de venda corporativa criado com sucesso!');
            }

            if (onSave) onSave();
            onClose();
        } catch (error) {
            console.error('Failed to save registro despesa venda corporativa:', error);
            toast.error(error.response?.data?.message || 'Falha ao salvar registro de despesa de venda corporativa', errorToastObject);
        } finally {
            setIsLoading(false);
        }
    };

    const handleCloseModal = () => {
        if (!hasUnsavedChanges()) {
            onClose();
            return;
        }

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
        if (e.target === e.currentTarget) {
            e.stopPropagation();
            handleCloseModal();
        }
    };

    if (!isOpen) return null;

    return (
        <>
            <dialog open={isOpen} className="modal modal-bottom sm:modal-middle">
                <div className="modal-box max-w-md p-3 bg-base-100 rounded-lg shadow-xl">
                    <div className="flex justify-between items-center border-b border-base-200 pb-2">
                        <h3 className="text-lg font-bold text-base-content">
                            {formData.id ? 'Editar Despesa de Venda Corporativa' : 'Nova Despesa de Venda Corporativa'}
                        </h3>
                        <button
                            onClick={handleCloseModal}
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
                                    <div className="overflow-x-auto max-h-40">
                                        <table className="table table-xs w-full">
                                            <thead>
                                                <tr>
                                                    <th className="text-xs">Descrição</th>
                                                    <th className="text-xs">Valor</th>
                                                    <th className="text-xs">Data</th>
                                                    <th className="text-xs">Ações</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {registros.map((registro, index) => (
                                                    <tr
                                                        key={registro.id || index}
                                                        className="text-xs hover:bg-base-200 cursor-pointer transition-colors duration-150"
                                                        onDoubleClick={() => handleEditListItem(index)}
                                                        title="Duplo clique para editar"
                                                    >
                                                        <td>{registro.descricao}</td>
                                                        <td>R$ {registro.displayValue || formatCurrency(registro.valor)}</td>
                                                        <td>{formatDateForDisplay(registro.data)}</td>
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
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>

                                    {/* Compact Total Card */}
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
                                                <div className="flex items-center gap-1">
                                                    <span className="text-xs">Total:</span>
                                                    <span className="text-sm font-bold text-error">{formatCurrency(totalValue)}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Descrição */}
                            <div className="form-control">
                                <label className="label py-1">
                                    <span className="label-text text-xs">Descrição*</span>
                                </label>
                                <input
                                    type="text"
                                    name="descricao"
                                    value={formData.descricao}
                                    onChange={handleChange}
                                    className={`input input-bordered input-sm w-full ${errors.descricao ? 'input-error' : ''}`}
                                    placeholder="Descrição da despesa"
                                />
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
                                        disabled={!formData.tipo_despesa_id}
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
                                    >
                                        <option value="">Selecione uma loja</option>
                                        {lojas?.map(loja => (
                                            <option key={loja.id} value={loja.id}>
                                                {loja.nome} ({loja.codigo})
                                            </option>
                                        ))}
                                    </select>
                                    {errors.loja_id && (
                                        <label className="label py-0">
                                            <span className="label-text-alt text-error text-xs">{errors.loja_id}</span>
                                        </label>
                                    )}
                                </div>

                                {/* Venda Corporativa */}
                                <div className="form-control">
                                    <label className="label py-1">
                                        <span className="label-text text-xs">Venda Corporativa*</span>
                                    </label>
                                    <select
                                        name="venda_corporativa_id"
                                        value={formData.venda_corporativa_id}
                                        onChange={handleChange}
                                        className={`select select-bordered select-sm w-full text-xs ${errors.venda_corporativa_id ? 'select-error' : ''}`}
                                    >
                                        {vendasCorporativas?.map(venda => (
                                            <option key={venda.id} value={venda.id}>
                                                {venda.nome}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.venda_corporativa_id && (
                                        <label className="label py-0">
                                            <span className="label-text-alt text-error text-xs">{errors.venda_corporativa_id}</span>
                                        </label>
                                    )}
                                </div>
                            </div>

                            {/* Comprovante File Upload - Only show in single entry mode */}
                            {!multipleEntries && (
                                <div className="form-control">
                                    <label className="label py-1">
                                        <span className="label-text text-xs">Comprovante</span>
                                    </label>
                                    <div className="flex flex-wrap items-center gap-1">
                                        <input
                                            type="file"
                                            ref={fileInputRef}
                                            onChange={handleFileChange}
                                            accept="image/*"
                                            className="hidden"
                                        />
                                        <button
                                            type="button"
                                            onClick={handleBrowseClick}
                                            className="btn btn-outline btn-xs"
                                        >
                                            <FaFileUpload className="mr-1 text-xs" /> Arquivo
                                        </button>

                                        {(comprovantePreview || comprovanteUrl) && (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={handleViewComprovante}
                                                    className="btn btn-outline btn-info btn-xs"
                                                >
                                                    <FaFileImage className="mr-1 text-xs" /> Ver
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={handleRemoveFile}
                                                    className="btn btn-outline btn-error btn-xs"
                                                >
                                                    <FaTrash className="text-xs" />
                                                </button>
                                            </>
                                        )}
                                    </div>
                                    {comprovanteFile && (
                                        <div className="mt-1 text-xs">
                                            Arquivo: {comprovanteFile.name.substring(0, 20)}...
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="flex justify-end gap-2 pt-2 border-t border-base-200 mt-2">
                                {multipleEntries && (
                                    <button
                                        type="button"
                                        onClick={addToRegistros}
                                        className="btn btn-secondary btn-xs"
                                    >
                                        <FaPlus className="mr-1 text-xs" /> Adicionar
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={handleCloseModal}
                                    className="btn btn-outline btn-xs"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    className="btn btn-primary btn-xs"
                                    disabled={isLoading || (multipleEntries && registros.length === 0)}
                                >
                                    {isLoading ? (
                                        <span className="loading loading-spinner loading-xs"></span>
                                    ) : (
                                        <>
                                            <FaSave className="mr-1 text-xs" />
                                            {formData.id ? 'Atualizar' : (multipleEntries ? `Salvar (${registros.length})` : 'Salvar')}
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    )}
                </div>

                {/* Modal backdrop - handles click to close with confirmation */}
                <div className="modal-backdrop" onClick={handleBackdropClick}></div>
            </dialog>

            {/* Comprovante Viewer Modal */}
            <ComprovanteModal
                isOpen={isComprovanteModalOpen}
                onClose={() => setIsComprovanteModalOpen(false)}
                imageUrl={comprovantePreview || comprovanteUrl}
            />
        </>
    );
}


