import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { toast } from 'react-toastify';
import {
    FaTimes,
    FaSave,
    FaPlus,
    FaTrash,
    FaCalculator,
    FaEdit,
    FaStore,
    FaChevronDown,
    FaChevronUp,
    FaUsers,
    FaCheck,
    FaExclamationTriangle,
    FaCheckCircle,
    FaClock,

    FaUser
} from 'react-icons/fa';
import Loading from '../Loading';
import MetaIndividualModal from './MetaIndividualModal';
import {
    formatCurrencyInput,
    formatDateForBackend,
    formatDateForDisplay,
    formatDateForDateInput,
    formatCurrency
} from '../../utils/formattDateCurrency';
import { errorToastObject } from '../../utils/toastObject';
import { instance } from '../../services/axios';
import { useCreateVendaIndividual } from '../../hooks/useMetaIndividualVendas';
import { useMetasIndividuais } from '../../hooks/useMetasIndividuais';
import { useMetas } from '../../hooks/useMetas';
import useUsuarios from '../../hooks/useUsuarios';

export default function HistoricoVendasMultiplaModal({
    isOpen,
    onClose,
    lojas = [],
    onSave
}) {
    const { colaboradores } = useUsuarios({
        initialFetch: true,
        useCache: true
    });
    const { createVenda, isCreating } = useCreateVendaIndividual();
    const { metasIndividuais, refetchMetasIndividuais } = useMetasIndividuais();
    const { metas } = useMetas();



    const [isLoading, setIsLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [isBreakdownExpanded, setIsBreakdownExpanded] = useState(false);

    // Base form data
    const [baseFormData, setBaseFormData] = useState({
        loja_id: '',
        data: formatDateForDisplay(new Date())
    });



    // Forms for each collaborator (multiple entry)
    const [colaboradorForms, setColaboradorForms] = useState({});
    
    // Track initial form values to detect meaningful changes
    const [initialFormValues, setInitialFormValues] = useState({});
    
    // Validation data for each collaborator's meta
    const [validationDataMap, setValidationDataMap] = useState({});
    
    // State for nested modals
    const [isMetaModalOpen, setIsMetaModalOpen] = useState(false);
    const [selectedColaboradorForMeta, setSelectedColaboradorForMeta] = useState(null);

    const initializationCompleted = useRef(false);

    // Get collaborators for selected store
    const storeColaboradores = useMemo(() => {
        if (!baseFormData.loja_id || !colaboradores) return [];
        
        return colaboradores.filter(colab => 
            colab.colaboradores?.some(col => col.loja_id === baseFormData.loja_id)
        );
    }, [baseFormData.loja_id, colaboradores]);

    // Check meta status for each collaborator on selected date
    const colaboradoresWithMetaStatus = useMemo(() => {
        if (!storeColaboradores.length || !baseFormData.data || !metasIndividuais) return [];
        
        return storeColaboradores.map(colab => {
            // Find valid metas for this collaborator on the selected date (no store filter like individual modal)
            const validMetas = metasIndividuais.filter(meta => {
                const isCorrectColaborador = meta.colaborador_id === colab.id;
                const isActive = meta.ativo === true;
                
                if (!isCorrectColaborador || !isActive) {
                    return false;
                }

                // Use string comparison like in the working individual modal
                const vendaDateString = formatDateForBackend(baseFormData.data).split('T')[0];
                const dataInicial = meta.data_inicial.split('T')[0];
                const dataFinal = meta.data_final.split('T')[0];
                const isInDateRange = vendaDateString >= dataInicial && vendaDateString <= dataFinal;
                
                return isInDateRange;
            });

            let metaStatus = 'no-meta';
            let statusIcon = '❌';
            let statusText = 'Sem Meta';
            let statusClass = 'text-error';

            if (validMetas.length > 0) {
                metaStatus = 'valid';
                statusIcon = '✅';
                statusText = 'Meta Válida';
                statusClass = 'text-success';
            }

            return {
                ...colab,
                validMetas,
                metaStatus,
                statusIcon,
                statusText,
                statusClass,
                canAddVenda: metaStatus === 'valid' || metaStatus === 'no-meta'
            };
        });
    }, [storeColaboradores, baseFormData.data, metasIndividuais]);

    // Get validation data for a specific meta
    const getValidationDataForMeta = useCallback(async (metaId) => {
        if (!metaId || metaId === 'orphan') return null;
        
        try {
            const response = await instance.get(`meta-individual/available-revenue?metaId=${metaId}`);
            return response.data;
        } catch (error) {
            console.error('Error fetching validation data:', error);
            return null;
        }
    }, []);

    // Get available metas for specific collaborator with integrity check
    const getAvailableMetasForColaborador = useCallback((colaboradorId) => {
        if (!colaboradorId || !baseFormData.data || !metasIndividuais) return [];

        const metasDoColaborador = metasIndividuais.filter(meta => 
            meta.colaborador_id === colaboradorId && meta.ativo
        );

        // If no metas for this collaborator, return only orphan option
        if (metasDoColaborador.length === 0) {
            return [{
                id: 'orphan',
                meta: { nome: 'Venda Órfã' },
                displayName: '🔄 Cadastrar sem meta (venda órfã)',
                disabled: false
            }];
        }

        const vendaDateString = formatDateForBackend(baseFormData.data).split('T')[0];
        const metasValidas = [];
        const metasInvalidas = [];

        metasDoColaborador.forEach(meta => {
            const dataInicial = meta.data_inicial.split('T')[0];
            const dataFinal = meta.data_final.split('T')[0];
            const isValid = vendaDateString >= dataInicial && vendaDateString <= dataFinal;
            
            if (isValid) {
                // Check if there's validation data available for this meta
                const validation = validationDataMap[meta.meta_id];
                const hasRevenue = validation ? validation.availableRevenue > 0 : true;
                
                metasValidas.push({
                    ...meta,
                    displayName: hasRevenue 
                        ? `${meta.meta?.nome || 'Meta sem nome'} ✅`
                        : `${meta.meta?.nome || 'Meta sem nome'} ⚠️ (Sem receita)`,
                    disabled: !hasRevenue
                });
            } else {
                // Only show metas from previous month or next month to limit list size
                const metaDate = new Date(meta.data_inicial);
                const selectedDate = new Date(formatDateForBackend(baseFormData.data));
                
                // Calculate the difference in months correctly considering year transitions
                const metaYear = metaDate.getFullYear();
                const metaMonth = metaDate.getMonth();
                const selectedYear = selectedDate.getFullYear();
                const selectedMonth = selectedDate.getMonth();
                
                const monthsDiff = (selectedYear - metaYear) * 12 + (selectedMonth - metaMonth);
                
                // Show only if within 1 month range (previous or next)
                if (Math.abs(monthsDiff) <= 1) {
                    const status = vendaDateString < dataInicial ? ' ⏰ (Futura)' : ' 📅 (Vencida)';
                    metasInvalidas.push({
                        ...meta,
                        displayName: `${meta.meta?.nome || 'Meta sem nome'}${status}`,
                        disabled: true
                    });
                }
            }
        });

        const allMetas = [...metasValidas, ...metasInvalidas];
        
        // Always add orphan option if no valid metas with revenue OR no valid metas at all
        const validMetasWithRevenue = metasValidas.filter(m => !m.disabled);
        const hasValidOptions = validMetasWithRevenue.length > 0;
        
        if (!hasValidOptions) {
            allMetas.unshift({
                id: 'orphan',
                meta: { nome: 'Venda Órfã' },
                displayName: '🔄 Cadastrar sem meta (venda órfã)',
                disabled: false
            });
        }

        return allMetas;
    }, [baseFormData.data, metasIndividuais, validationDataMap]);

    // Generate vendas from all forms with data
    const generateVendasFromForms = useCallback(() => {
        const newVendas = [];
        
        Object.entries(colaboradorForms).forEach(([colaboradorId, form]) => {
            if (form.valor > 0) {
                const colaborador = colaboradores?.find(c => c.id === colaboradorId);
                const availableMetas = getAvailableMetasForColaborador(colaboradorId);
                const meta = availableMetas.find(m => m.id === form.meta_individual_id);

                const newVenda = {
                    id: `${colaboradorId}-${Date.now()}`, // unique temporary ID
                    colaborador_id: colaboradorId,
                    colaborador: colaborador,
                    meta_individual_id: form.meta_individual_id === 'orphan' ? null : form.meta_individual_id,
                    meta: meta?.id !== 'orphan' ? meta : null,
                    valor: form.valor,
                    displayValue: form.displayValue,
                    data: baseFormData.data,
                    observacoes: form.observacoes || '',
                    isOrphan: form.meta_individual_id === 'orphan'
                };

                newVendas.push(newVenda);
            }
        });
        
        return newVendas;
    }, [colaboradorForms, colaboradores, getAvailableMetasForColaborador, baseFormData.data]);

    // Get only changed vendas for optimized bulk update
    const getChangedVendas = useCallback(() => {
        const changedVendas = [];
        
        Object.entries(colaboradorForms).forEach(([colaboradorId, form]) => {
            const initial = initialFormValues[colaboradorId];
            if (!initial) return;
            
            // Check if there are meaningful changes
            const hasChanges = (
                form.valor > 0 || // Any value entered
                form.observacoes.trim() !== initial.observacoes.trim() || // Observacoes changed
                (form.meta_individual_id !== initial.meta_individual_id && form.valor > 0) // Meta changed with value
            );
            
            if (hasChanges && form.valor > 0) {
                const colaborador = colaboradores?.find(c => c.id === colaboradorId);
                const availableMetas = getAvailableMetasForColaborador(colaboradorId);
                const meta = availableMetas.find(m => m.id === form.meta_individual_id);

                changedVendas.push({
                    id: `${colaboradorId}-${Date.now()}`,
                    colaborador_id: colaboradorId,
                    colaborador: colaborador,
                    meta_individual_id: form.meta_individual_id === 'orphan' ? null : form.meta_individual_id,
                    meta: meta?.id !== 'orphan' ? meta : null,
                    valor: form.valor,
                    displayValue: form.displayValue,
                    data: baseFormData.data,
                    observacoes: form.observacoes || '',
                    isOrphan: form.meta_individual_id === 'orphan'
                });
            }
        });
        
        return changedVendas;
    }, [colaboradorForms, initialFormValues, colaboradores, getAvailableMetasForColaborador, baseFormData.data]);

    // Calculate totals from forms
    const {
        totalVendas,
        countVendas,
        colaboradorBreakdown
    } = useMemo(() => {
        const vendasFromForms = generateVendasFromForms();
        
        if (vendasFromForms.length === 0) {
            return {
                totalVendas: 0,
                countVendas: 0,
                colaboradorBreakdown: {}
            };
        }

        let total = 0;
        let breakdown = {};

        vendasFromForms.forEach(venda => {
            const valor = parseFloat(venda.valor) || 0;
            const colaboradorId = venda.colaborador_id;
            const colaborador = colaboradores?.find(c => c.id === colaboradorId);
            const colaboradorNome = colaborador?.username || colaborador?.email || 'Colaborador Desconhecido';

            total += valor;

            if (!breakdown[colaboradorId]) {
                breakdown[colaboradorId] = {
                    id: colaboradorId,
                    nome: colaboradorNome,
                    total: 0,
                    count: 0
                };
            }

            breakdown[colaboradorId].total += valor;
            breakdown[colaboradorId].count++;
        });

        return {
            totalVendas: total,
            countVendas: vendasFromForms.length,
            colaboradorBreakdown: breakdown
        };
    }, [generateVendasFromForms, colaboradores]);

    // Helper function to safely parse currency values
    const parseCurrencyValue = useCallback((value) => {
        if (typeof value === 'number') return value;
        if (!value) return 0;

        try {
            return parseFloat(value.toString().replace(/\./g, '').replace(',', '.')) || 0;
        } catch (e) {
            console.error("Error parsing currency value:", e, value);
            return 0;
        }
    }, []);

    // Initialize modal
    useEffect(() => {
        if (isOpen && !initializationCompleted.current) {
            initializationCompleted.current = true;

            setBaseFormData({
                loja_id: '',
                data: formatDateForDisplay(new Date())
            });

            setColaboradorForms({});
            setInitialFormValues({});
            setErrors({});
        } else if (!isOpen) {
            initializationCompleted.current = false;
        }
    }, [isOpen]);

    // Smart cache validation when date changes
    useEffect(() => {
        if (isOpen && baseFormData.data) {
            // Parse date to check if it's outside cache range (more than 6 months ago)
            const targetDate = new Date(formatDateForBackend(baseFormData.data));
            const sixMonthsAgo = new Date();
            sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
            
            // Only refetch if date is older than 6 months (outside cache range)
            if (targetDate < sixMonthsAgo) {
                console.log('Date outside cache range, refetching metas:', targetDate);
                refetchMetasIndividuais();
            }
        }
    }, [isOpen, baseFormData.data, refetchMetasIndividuais]);

    // Initialize colaborador forms when store collaborators change
    useEffect(() => {
        if (colaboradoresWithMetaStatus.length > 0) {
            setColaboradorForms(prev => {
                const newForms = {};
                const newInitialValues = {};
                
                colaboradoresWithMetaStatus.forEach(colab => {
                    // Preserve existing form data if it exists
                    const existingForm = prev[colab.id] || {};
                    
                    const formData = {
                        meta_individual_id: existingForm.meta_individual_id || 
                            (colab.validMetas.length > 0 ? colab.validMetas[0].id : 'orphan'),
                        valor: existingForm.valor || 0,
                        displayValue: existingForm.displayValue || '',
                        observacoes: existingForm.observacoes || ''
                    };
                    
                    // Clear invalid meta selection if collaborator no longer has valid metas
                    if (existingForm.meta_individual_id && 
                        existingForm.meta_individual_id !== 'orphan' &&
                        !colab.validMetas.some(m => m.id === existingForm.meta_individual_id)) {
                        formData.meta_individual_id = colab.validMetas.length > 0 ? colab.validMetas[0].id : 'orphan';
                    }
                    
                    newForms[colab.id] = formData;
                    
                    // Save initial values (only if not already set)
                    if (!initialFormValues[colab.id]) {
                        newInitialValues[colab.id] = {
                            meta_individual_id: formData.meta_individual_id,
                            valor: 0,
                            displayValue: '',
                            observacoes: ''
                        };
                    }
                });
                
                // Update initial values only for new collaborators
                if (Object.keys(newInitialValues).length > 0) {
                    setInitialFormValues(prev => ({ ...prev, ...newInitialValues }));
                }
                
                return newForms;
            });
        }
    }, [colaboradoresWithMetaStatus, initialFormValues]);

    // Load validation data for all valid metas
    useEffect(() => {
        const loadValidationData = async () => {
            const newValidationData = {};
            
            // Get all unique meta_ids from valid metas
            const metaIds = new Set();
            colaboradoresWithMetaStatus.forEach(colab => {
                colab.validMetas.forEach(meta => {
                    if (meta.meta_id) {
                        metaIds.add(meta.meta_id);
                    }
                });
            });
            
            // Load validation data for each meta
            for (const metaId of metaIds) {
                const validation = await getValidationDataForMeta(metaId);
                if (validation) {
                    newValidationData[metaId] = validation;
                }
            }
            
            setValidationDataMap(newValidationData);
        };
        
        if (colaboradoresWithMetaStatus.length > 0) {
            loadValidationData();
        }
    }, [colaboradoresWithMetaStatus, getValidationDataForMeta]);

    // Check if there are meaningful unsaved changes
    const hasUnsavedChanges = useCallback(() => {
        // Check if base form has meaningful changes (loja selected but no data entered)
        if (baseFormData.loja_id !== '' && countVendas === 0) {
            return false; // Just selecting a store without entering data is not a meaningful change
        }
        
        // Check if any colaborador form has meaningful changes compared to initial values
        const hasMeaningfulChanges = Object.entries(colaboradorForms).some(([colaboradorId, form]) => {
            const initial = initialFormValues[colaboradorId];
            if (!initial) return form.valor > 0 || form.observacoes.trim() !== '';
            
            return (
                form.valor > 0 || // Any value entered
                form.observacoes.trim() !== initial.observacoes.trim() || // Observacoes changed
                (form.meta_individual_id !== initial.meta_individual_id && form.valor > 0) // Meta changed with value
            );
        });
        
        return hasMeaningfulChanges;
    }, [baseFormData, colaboradorForms, initialFormValues, countVendas]);

    // Handle form input changes
    const handleChange = useCallback((e) => {
        const { name, value } = e.target;

        if (name === 'data' && e.target.type === 'date') {
            if (value) {
                const [year, month, day] = value.split('-');
                const formattedDate = `${day}-${month}-${year}`;
                setBaseFormData(prev => ({ ...prev, [name]: formattedDate }));
            } else {
                setBaseFormData(prev => ({ ...prev, [name]: '' }));
            }
        } else {
            setBaseFormData(prev => ({ ...prev, [name]: value }));
        }

        // Clear error for this field when changed
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: null }));
        }
    }, [errors]);

    // Handle colaborador form changes
    const handleColaboradorFormChange = useCallback((colaboradorId, fieldName, value) => {
        setColaboradorForms(prev => {
            const currentForm = prev[colaboradorId] || {};
            
            if (fieldName === 'valor') {
                const formattedValue = formatCurrencyInput(value);
                const numericValue = parseCurrencyValue(formattedValue);
                
                return {
                    ...prev,
                    [colaboradorId]: {
                        ...currentForm,
                        displayValue: formattedValue,
                        valor: numericValue
                    }
                };
            } else {
                return {
                    ...prev,
                    [colaboradorId]: {
                        ...currentForm,
                        [fieldName]: value
                    }
                };
            }
        });

        // Clear error for this field when changed
        const errorKey = `${colaboradorId}_${fieldName}`;
        if (errors[errorKey]) {
            setErrors(prev => ({ ...prev, [errorKey]: null }));
        }
    }, [errors, parseCurrencyValue]);

    // Handle currency blur formatting
    const handleCurrencyBlur = useCallback((colaboradorId) => {
        const form = colaboradorForms[colaboradorId];
        if (form?.valor > 0) {
            const formatted = formatCurrency(form.valor);
            setColaboradorForms(prev => ({
                ...prev,
                [colaboradorId]: {
                    ...prev[colaboradorId],
                    displayValue: formatted
                }
            }));
        }
    }, [colaboradorForms]);

    // Handle opening meta modal for specific collaborator
    const handleOpenMetaModal = useCallback((colaboradorId) => {
        setSelectedColaboradorForMeta(colaboradorId);
        setIsMetaModalOpen(true);
    }, []);

    // Handle closing meta modal and refresh if meta was created
    const handleCloseMetaModal = useCallback((shouldRefresh = false) => {
        setIsMetaModalOpen(false);
        setSelectedColaboradorForMeta(null);
        
        if (shouldRefresh) {
            // Refresh metas and validation data
            refetchMetasIndividuais();
        }
    }, [refetchMetasIndividuais]);

    // Validate forms before submission
    const validateAllForms = useCallback(() => {
        const newErrors = {};

        if (!baseFormData.loja_id) {
            newErrors.loja_id = 'Loja é obrigatória';
        }

        if (!baseFormData.data) {
            newErrors.data = 'Data é obrigatória';
        }

        // Validate each colaborador form that has data
        Object.entries(colaboradorForms).forEach(([colaboradorId, form]) => {
            if (form.valor > 0) {
                if (!form.meta_individual_id) {
                    newErrors[`${colaboradorId}_meta`] = 'Meta é obrigatória quando valor é preenchido';
                }
            }
        });

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    }, [baseFormData, colaboradorForms]);



    // Handle submission
    const handleSubmit = useCallback(async (e) => {
        e.preventDefault();

        if (!validateAllForms()) {
            toast.error('Corrija os erros antes de salvar');
            return;
        }

        const vendasToCreate = getChangedVendas();
        
        if (vendasToCreate.length === 0) {
            toast.error('Adicione pelo menos uma venda');
            return;
        }

        try {
            setIsLoading(true);

            // Create only changed vendas (optimized)
            for (const venda of vendasToCreate) {
                const vendaData = {
                    valor: venda.valor,
                    data_venda: formatDateForBackend(venda.data),
                    observacoes: venda.observacoes,
                    meta_individual_id: venda.meta_individual_id,
                    colaborador_id: venda.colaborador_id,
                    loja_id: baseFormData.loja_id
                };

                await createVenda(vendaData);
            }

            toast.success(`${vendasToCreate.length} vendas criadas com sucesso!`);
            onSave && onSave();
            onClose();

        } catch (error) {
            console.error('Error creating vendas:', error);
            toast.error('Erro ao criar vendas', errorToastObject);
        } finally {
            setIsLoading(false);
        }
    }, [validateAllForms, getChangedVendas, createVenda, onSave, onClose]);

    // Handle close modal with unsaved changes check
    const handleCloseModal = useCallback(() => {
        if (!hasUnsavedChanges()) {
            onClose();
            return;
        }

        toast.dismiss();
        toast.info(
            <div className="text-sm">
                <p className="font-medium mb-2">Você tem alterações não salvas.</p>
                <p className="mb-2">Deseja descartar as alterações?</p>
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
    }, [hasUnsavedChanges, onClose]);

    const handleBackdropClick = useCallback((e) => {
        if (e.target === e.currentTarget) {
            e.stopPropagation();
            handleCloseModal();
        }
    }, [handleCloseModal]);

    if (!isOpen) return null;

    return (
        <dialog open={isOpen} className="modal modal-bottom sm:modal-middle">
            <div className="modal-box max-w-4xl p-3 border-1 border-white">
                {/* Header */}
                <div className="flex justify-between items-center mb-2">
                    <h3 className="text-base font-medium flex items-center gap-2">
                        <FaUsers className="text-primary" />
                        Histórico de Vendas Múltiplas
                    </h3>
                    <button
                        onClick={handleCloseModal}
                        className="btn btn-xs btn-circle btn-ghost"
                    >
                        <FaTimes />
                    </button>
                </div>

                {isLoading || isCreating ? (
                    <Loading />
                ) : (
                    <>
                        {/* Summary Card - Show when there are vendas */}
                        {countVendas > 0 && (
                            <div className="bg-base-200 shadow-sm rounded-lg p-2 mb-2">
                                <div className="flex justify-between items-center">
                                    <div className="flex items-center gap-1">
                                        <FaCalculator size={10} className="text-primary" />
                                        <span className="text-xs font-medium">Resumo</span>
                                    </div>
                                    <div className="flex flex-col items-end w-full">
                                        <div className="flex justify-between w-full items-center">
                                            <button
                                                type="button"
                                                onClick={() => setIsBreakdownExpanded(!isBreakdownExpanded)}
                                                className="btn btn-xs btn-ghost"
                                                title={isBreakdownExpanded ? "Ocultar detalhes" : "Mostrar detalhes por colaborador"}
                                            >
                                                {isBreakdownExpanded ?
                                                    <FaChevronUp size={8} /> :
                                                    <FaChevronDown size={8} />
                                                }
                                            </button>
                                            <div className="flex items-center gap-1">
                                                <span className="text-xs">Total:</span>
                                                <span className="text-sm font-bold text-primary">{formatCurrency(totalVendas)}</span>
                                            </div>
                                        </div>

                                        {/* Expandable Collaborator Breakdown */}
                                        {isBreakdownExpanded && Object.keys(colaboradorBreakdown).length > 0 && (
                                            <div className="mt-2 w-full border-t border-base-300 pt-2">
                                                <h5 className="text-xs font-medium mb-1">Detalhes por Colaborador</h5>
                                                <div className="space-y-1">
                                                    {Object.values(colaboradorBreakdown).map((colaborador) => (
                                                        <div key={colaborador.id} className="bg-base-100 p-2 rounded border">
                                                            <div className="flex justify-between items-center">
                                                                <span className="text-xs font-bold text-primary">
                                                                    {colaborador.nome} ({colaborador.count} vendas)
                                                                </span>
                                                                <span className="text-xs font-bold">
                                                                    {formatCurrency(colaborador.total)}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-3">
                            {/* Store and Date Selection */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {/* Loja */}
                                <div className="form-control">
                                    <label className="label py-0">
                                        <span className="label-text text-xs font-medium">
                                            <FaStore className="inline mr-1" />
                                            Loja*
                                        </span>
                                    </label>
                                    <select
                                        name="loja_id"
                                        value={baseFormData.loja_id}
                                        onChange={handleChange}
                                        className={`select select-bordered select-sm w-full ${errors.loja_id ? 'select-error' : ''}`}
                                    >
                                        <option value="">Selecione uma loja</option>
                                        {Array.isArray(lojas) && lojas.map(loja => (
                                            <option key={loja.id} value={loja.id}>{loja.nome}</option>
                                        ))}
                                    </select>
                                    {errors.loja_id && <span className="text-error text-xs mt-0.5">{errors.loja_id}</span>}
                                </div>

                                {/* Data */}
                                <div className="form-control">
                                    <label className="label py-0">
                                        <span className="label-text text-xs font-medium">Data das Vendas*</span>
                                    </label>
                                    <input
                                        type="date"
                                        name="data"
                                        value={formatDateForDateInput(baseFormData.data)}
                                        onChange={handleChange}
                                        className={`input input-bordered input-sm w-full ${errors.data ? 'input-error' : ''}`}
                                    />
                                    {errors.data && <span className="text-error text-xs mt-0.5">{errors.data}</span>}
                                </div>
                            </div>

                            {/* Nova Meta Button - Show when store is selected */}
                            {baseFormData.loja_id && (
                                <div className="flex justify-start mb-3">
                                    <button
                                        type="button"
                                        onClick={() => handleOpenMetaModal(null)}
                                        className="btn btn-xs btn-soft btn-primary"
                                        title="Criar nova meta individual"
                                    >
                                        <FaPlus size={8} />
                                        Nova Meta Individual
                                    </button>
                                </div>
                            )}

                            {/* Collaborators Forms - Show when store and date are selected */}
                            {baseFormData.loja_id && baseFormData.data && colaboradoresWithMetaStatus.length > 0 && (
                                <div className="bg-base-100 border border-base-300 rounded-lg p-3">
                                    <h4 className="text-xs font-medium mb-2 flex items-center gap-1">
                                        <FaUsers className="text-primary" size={12} />
                                        Colaboradores ({colaboradoresWithMetaStatus.length})
                                    </h4>

                                    <div className="space-y-2 max-h-96 overflow-y-auto">
                                        {colaboradoresWithMetaStatus.map(colab => {
                                            const form = colaboradorForms[colab.id] || {};
                                            const availableMetas = getAvailableMetasForColaborador(colab.id);
                                            
                                            return (
                                                <div key={colab.id} className="border border-base-300 rounded p-2">
                                                    {/* Colaborador Header */}
                                                    <div className="flex justify-between items-center mb-1">
                                                        <div>
                                                            <div className="text-xs font-medium flex items-center gap-1">
                                                                <FaUser className="text-secondary" size={10} />
                                                                {colab.username || colab.email}
                                                            </div>
                                                            <div className={`text-xs ${colab.statusClass} flex items-center gap-1`}>
                                                                <span>{colab.statusIcon}</span>
                                                                <span>{colab.statusText}</span>
                                                                {colab.validMetas.length > 0 && (
                                                                    <span className="text-base-content/60">
                                                                        • {colab.validMetas.length} meta(s)
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Form Fields */}
                                                    {colab.canAddVenda && (
                                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                                                            {/* Meta Individual */}
                                                            <div className="form-control">
                                                                <label className="label py-0">
                                                                    <span className="label-text text-xs">Meta*</span>
                                                                </label>
                                                                <select
                                                                    value={form.meta_individual_id || ''}
                                                                    onChange={(e) => handleColaboradorFormChange(colab.id, 'meta_individual_id', e.target.value)}
                                                                    className={`select select-bordered select-sm w-full ${errors[`${colab.id}_meta`] ? 'select-error' : ''}`}
                                                                >
                                                                    <option value="">Selecione</option>
                                                                    {availableMetas.map(meta => (
                                                                        <option 
                                                                            key={meta.id} 
                                                                            value={meta.disabled ? '' : meta.id}
                                                                            disabled={meta.disabled}
                                                                        >
                                                                            {meta.displayName || meta.meta?.nome}
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                                {errors[`${colab.id}_meta`] && <span className="text-error text-xs mt-0.5">{errors[`${colab.id}_meta`]}</span>}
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
                                                                        value={form.displayValue || ''}
                                                                        onChange={(e) => handleColaboradorFormChange(colab.id, 'valor', e.target.value)}
                                                                        onBlur={() => handleCurrencyBlur(colab.id)}
                                                                        className="input input-bordered input-sm w-full pl-6"
                                                                        placeholder="0,00"
                                                                    />
                                                                </div>
                                                            </div>

                                                            {/* Observações */}
                                                            <div className="form-control">
                                                                <label className="label py-0">
                                                                    <span className="label-text text-xs">Observações</span>
                                                                </label>
                                                                <input
                                                                    type="text"
                                                                    value={form.observacoes || ''}
                                                                    onChange={(e) => handleColaboradorFormChange(colab.id, 'observacoes', e.target.value)}
                                                                    className="input input-bordered input-sm w-full"
                                                                    placeholder="Opcional"
                                                                />
                                                            </div>
                                                        </div>
                                                    )}

                                                    {!colab.canAddVenda && (
                                                        <div className="text-xs text-base-content/60 italic">
                                                            Sem meta válida para esta data
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Modal Actions */}
                            <div className="modal-action mt-4 flex-wrap gap-2">
                                <button
                                    type="button"
                                    className="btn btn-outline btn-sm"
                                    onClick={handleCloseModal}
                                    disabled={isLoading}
                                >
                                    <span className="text-xs">Cancelar</span>
                                </button>

                                <button
                                    type="submit"
                                    className="btn btn-primary btn-sm"
                                    disabled={isLoading || countVendas === 0}
                                >
                                    <FaSave size={12} className="mr-1" />
                                    <span className="text-xs">
                                        {isLoading ? 'Salvando...' : `Salvar ${countVendas} Vendas`}
                                    </span>
                                </button>
                            </div>
                        </form>
                    </>
                )}
            </div>

            <div className="modal-backdrop" onClick={handleBackdropClick}></div>
            
            {/* Meta Individual Modal */}
            {isMetaModalOpen && (
                <MetaIndividualModal
                    isOpen={isMetaModalOpen}
                    onClose={handleCloseMetaModal}
                    metaIndividualId={null}
                    onSave={handleCloseMetaModal}
                    colaboradores={colaboradores}
                    metas={metas}
                    metasIndividuais={metasIndividuais}
                    currentUser={null}
                    canEditSelf={true}
                    canEditOthers={true}
                />
            )}
        </dialog>
    );
}
