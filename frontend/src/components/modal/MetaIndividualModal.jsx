import React, { useState, useEffect, useCallback, useRef } from 'react';
import { FaTimes, FaSave, FaStore, FaMoneyBillWave, FaChartPie, FaExclamationTriangle, FaLink, FaPlus } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { errorToastObject } from '../../utils/toastObject';
import Loading from '../Loading';
import {
    formatDateForDisplay,
    formatDateForBackend,
    formatDateForDateInput,
    formatCurrencyInput,
    formatCurrency
} from '../../utils/formattDateCurrency';
import { useMetasIndividuais } from '../../hooks/useMetasIndividuais';
import { useMetas } from '../../hooks/useMetas';
import { useLojas } from '../../hooks/useLojas';
import { usePermissions } from '../../hooks/usePermissions';
import { haveMetaIndividualRecordsChanged } from '../../utils/recordComparison';
import OrphanSalesLinkingModal from './OrphanSalesLinkingModal';
import MetaModal from './MetaModal';

export default function MetaIndividualModal({
    isOpen,
    onClose,
    metaIndividualId,
    onSave,
    metasIndividuais = [],
    metas = [],
    colaboradores = [],
    currentUser,
    canEditSelf,
    canEditOthers
}) {
    const navigate = useNavigate();
    const { lojas } = useLojas();
    const { checkPermission } = usePermissions();
    
    // Permission checks
    const canViewAllStores = checkPermission(['ADMIN', 'ALL_LOJAS_METAS_INDIVIDUAIS']);
    
    // State for store filter
    const [selectedLoja, setSelectedLoja] = useState('');
    

    
    // Create a function to get the initial state - this ensures dates are always fresh
    const getInitialFormState = useCallback(() => ({
        id: '',
        meta_id: '',
        colaborador_id: currentUser?.id || '',
        valor_meta: 0,
        valor_realizado: 0,
        desafio_percentual: 30,
        super_meta_percentual: 50,
        data_inicial: formatDateForDisplay(new Date()),
        data_final: formatDateForDisplay(new Date()),
        ativo: true
    }), [currentUser]);

    const [formData, setFormData] = useState(getInitialFormState());
    const [errors, setErrors] = useState({});
    const [displayValorMeta, setDisplayValorMeta] = useState('');
    const [displayValorRealizado, setDisplayValorRealizado] = useState('');
    const [originalData, setOriginalData] = useState(null);
    const [availableColaboradores, setAvailableColaboradores] = useState([]);
    
    // Orphan sales linking states
    const [showOrphanSalesModal, setShowOrphanSalesModal] = useState(false);
    const [savedMetaIndividual, setSavedMetaIndividual] = useState(null);
    
    // State for MetaModal
    const [isMetaModalOpen, setIsMetaModalOpen] = useState(false);

    // Use ref to prevent infinite loops
    const isInitialMount = useRef(true);
    const dataInitialized = useRef(false);
    const metaIdChanged = useRef(false);
    const [valorMetaManuallyEdited, setValorMetaManuallyEdited] = useState(false);



    // Filter active metas from the passed metas prop
    const activeMetas = metas.filter(meta => meta.ativo);

    // Use the metasIndividuais hook for CRUD operations
    const {
        createMetaIndividual,
        isCreating,
        isUpdating,
        useMetaIndividualById
    } = useMetasIndividuais();

    const {
        updateMetaIndividualWithParent,
        isUpdatingWithParent
    } = useMetas();

    // Fetch meta individual details if editing
    const {
        data: metaIndividualData,
        isLoading: isLoadingMetaIndividual,
        refetch: refetchMetaIndividual
    } = useMetaIndividualById(metaIndividualId);

    // Force refetch when modal opens or metaIndividualId changes
    useEffect(() => {
        if (isOpen && metaIndividualId) {
            // Reset the initialization flag
            dataInitialized.current = false;
            // Force refetch the data
            refetchMetaIndividual();
        }
    }, [isOpen, metaIndividualId, refetchMetaIndividual]);

    // Determine if we're in a loading state
    const isLoading = isLoadingMetaIndividual || isCreating || isUpdating || isUpdatingWithParent;

    // Check if user can edit this meta individual
    const canEditThisMeta = useCallback(() => {
        if (!metaIndividualData) return true; // For new metas

        const isOwnMeta = metaIndividualData.colaborador_id === currentUser?.id;
        return isOwnMeta ? canEditSelf : canEditOthers;
    }, [metaIndividualData, currentUser, canEditSelf, canEditOthers]);

    // Function to filter available colaboradores based on meta_id and store
    const filterAvailableColaboradores = useCallback((metaId, currentColaboradorId = null) => {
        let baseColaboradores = colaboradores;
        
        // Filter by selected store if one is selected
        if (selectedLoja) {
            baseColaboradores = colaboradores.filter(colaborador => 
                colaborador.colaboradores?.some(col => col.loja_id === selectedLoja)
            );
        }
        
        if (!metaId) {
            // If user doesn't have permission to edit others, only show themselves
            if (!canEditOthers && currentUser) {
                setAvailableColaboradores(baseColaboradores.filter(c => c.id === currentUser.id));
                return;
            }

            setAvailableColaboradores(baseColaboradores);
            return;
        }

        // Get all colaboradores who already have this meta assigned
        const assignedColaboradorIds = metasIndividuais
            .filter(meta => meta.meta_id === metaId && meta.id !== metaIndividualId)
            .map(meta => meta.colaborador_id);

        // Filter out colaboradores who already have this meta, but include the current one if editing
        let available = baseColaboradores.filter(colaborador =>
            !assignedColaboradorIds.includes(colaborador.id) ||
            colaborador.id === currentColaboradorId
        );

        // If user doesn't have permission to edit others, only show themselves
        if (!canEditOthers && currentUser) {
            available = available.filter(c => c.id === currentUser.id);
        }

        setAvailableColaboradores(available);
    }, [colaboradores, metasIndividuais, metaIndividualId, canEditOthers, currentUser, selectedLoja]);

    // Update available colaboradores when store selection changes
    useEffect(() => {
        if (isOpen) {
            filterAvailableColaboradores(formData.meta_id, formData.colaborador_id);
        }
    }, [selectedLoja, isOpen, filterAvailableColaboradores, formData.meta_id, formData.colaborador_id]);

    // Handle Meta Modal - open modal instead of navigating
    const handleOpenMetaModal = useCallback(() => {
        setIsMetaModalOpen(true);
    }, []);

    // Initialize form when modal opens or metaIndividualId changes
    useEffect(() => {
        if (isOpen) {
            if (!metaIndividualId) {
                // New meta individual - reset the manually edited flag
                setValorMetaManuallyEdited(false);

                // Rest of the initialization code...
                const freshInitialState = getInitialFormState();
                setFormData(freshInitialState);
                setOriginalData(freshInitialState);
                setDisplayValorMeta('0,00');
                setDisplayValorRealizado('0,00');
                dataInitialized.current = true;

                // Initialize with appropriate colaboradores
                filterAvailableColaboradores(null);
            } else {
                // Reset the initialization flag when editing
                dataInitialized.current = false;
            }
        }
    }, [isOpen, metaIndividualId, getInitialFormState, filterAvailableColaboradores]);

    // Update form when meta individual data is loaded
    useEffect(() => {
        // Skip if no data or already initialized
        if (!metaIndividualData || dataInitialized.current) return;

        const formattedData = {
            ...metaIndividualData,
            meta_id: metaIndividualData.meta_id,
            colaborador_id: metaIndividualData.colaborador_id,
            data_inicial: formatDateForDisplay(metaIndividualData.data_inicial),
            data_final: formatDateForDisplay(metaIndividualData.data_final),
            desafio_percentual: metaIndividualData.desafio_percentual || 30,
            super_meta_percentual: metaIndividualData.super_meta_percentual || 50,
            ativo: metaIndividualData.ativo !== undefined ? metaIndividualData.ativo : true
        };

        setFormData(formattedData);
        setOriginalData(formattedData);

        // Format valor_meta for display
        if (typeof metaIndividualData.valor_meta === 'number') {
            setDisplayValorMeta(metaIndividualData.valor_meta.toLocaleString('pt-BR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }));
        } else if (typeof metaIndividualData.valor_meta === 'string') {
            let valueStr = metaIndividualData.valor_meta.replace(/R\$/, '').trim();
            valueStr = valueStr.replace(/\./g, '').replace(',', '.');
            const numericValue = parseFloat(valueStr) || 0;

            setDisplayValorMeta(numericValue.toLocaleString('pt-BR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }));
        } else {
            setDisplayValorMeta('0,00');
        }

        // Format valor_realizado for display
        if (typeof metaIndividualData.valor_realizado === 'number') {
            setDisplayValorRealizado(metaIndividualData.valor_realizado.toLocaleString('pt-BR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }));
        } else if (typeof metaIndividualData.valor_realizado === 'string') {
            let valueStr = metaIndividualData.valor_realizado.replace(/R\$/, '').trim();
            valueStr = valueStr.replace(/\./g, '').replace(',', '.');
            const numericValue = parseFloat(valueStr) || 0;

            setDisplayValorRealizado(numericValue.toLocaleString('pt-BR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }));
        } else {
            setDisplayValorRealizado('0,00');
        }

        // Mark as initialized to prevent further updates
        dataInitialized.current = true;

        // Filter available colaboradores for editing
        if (metaIndividualData.meta_id) {
            filterAvailableColaboradores(metaIndividualData.meta_id, metaIndividualData.colaborador_id);
        }
    }, [metaIndividualData, filterAvailableColaboradores]);

    // Handle meta_id changes separately to avoid loops
    useEffect(() => {
        if (isInitialMount.current) {
            isInitialMount.current = false;
            return;
        }

        // Only proceed if meta_id has changed and we're not already processing a change
        if (!formData.meta_id || metaIdChanged.current) return;

        // Set flag to prevent re-entry
        metaIdChanged.current = true;

        // Find the selected meta from activeMetas
        const selectedMeta = activeMetas.find(meta => meta.id === formData.meta_id);

        if (selectedMeta) {
            // Only update these values if we're creating a new record AND the valor_meta hasn't been manually edited
            if (!metaIndividualId && !valorMetaManuallyEdited) {
                // Set the valor_meta from the selected meta
                if (typeof selectedMeta.valor === 'number') {
                    setFormData(prev => ({ ...prev, valor_meta: selectedMeta.valor }));
                    setDisplayValorMeta(selectedMeta.valor.toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }));
                } else if (typeof selectedMeta.valor === 'string') {
                    let valueStr = selectedMeta.valor.replace(/R\$/, '').trim();
                    valueStr = valueStr.replace(/\./g, '').replace(',', '.');
                    const numericValue = parseFloat(valueStr) || 0;

                    setFormData(prev => ({ ...prev, valor_meta: numericValue }));
                    setDisplayValorMeta(numericValue.toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }));
                }

                // Set dates from the selected meta
                if (selectedMeta.data_inicial) {
                    setFormData(prev => ({
                        ...prev,
                        data_inicial: formatDateForDisplay(new Date(selectedMeta.data_inicial))
                    }));
                }

                if (selectedMeta.data_final) {
                    setFormData(prev => ({
                        ...prev,
                        data_final: formatDateForDisplay(new Date(selectedMeta.data_final))
                    }));
                }

                // Set percentages from the selected meta if available
                if (selectedMeta.desafio_percentual) {
                    setFormData(prev => ({
                        ...prev,
                        desafio_percentual: selectedMeta.desafio_percentual
                    }));
                }

                if (selectedMeta.super_meta_percentual) {
                    setFormData(prev => ({
                        ...prev,
                        super_meta_percentual: selectedMeta.super_meta_percentual
                    }));
                }
            }
        }

        // Filter available colaboradores for the selected meta
        if (!metaIndividualId) {
            filterAvailableColaboradores(formData.meta_id);
        }

        // Reset the flag after a short delay
        setTimeout(() => {
            metaIdChanged.current = false;
        }, 100);
    }, [formData.meta_id, activeMetas, metaIndividualId, filterAvailableColaboradores, valorMetaManuallyEdited]);

    // Reset available colaboradores when no meta is selected
    useEffect(() => {
        if (!formData.meta_id) {
            filterAvailableColaboradores(null);
        }
    }, [formData.meta_id, filterAvailableColaboradores]);

    const hasDataChanged = () => {
        if (!originalData) return true;
        return haveMetaIndividualRecordsChanged(formData, originalData);
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        if (type === 'checkbox') {
            setFormData(prev => ({ ...prev, [name]: checked }));
        } else if (['valor_meta', 'valor_realizado'].includes(name)) {
            // Set flag when valor_meta is manually edited
            if (name === 'valor_meta') {
                setValorMetaManuallyEdited(true);
            }

            // For currency field - use the formatCurrencyInput function
            if (value === '') {
                if (name === 'valor_meta') {
                    setDisplayValorMeta('');
                } else {
                    setDisplayValorRealizado('');
                }
                setFormData(prev => ({ ...prev, [name]: 0 }));
            } else {
                // Allow numeric input, comma, and dot
                if (/^[0-9.,]*$/.test(value)) {
                    // Remove existing formatting to get clean input
                    const cleanValue = value.replace(/\./g, '').replace(',', '');

                    // Format with thousands separators
                    const formattedValue = formatCurrencyInput(cleanValue);

                    if (name === 'valor_meta') {
                        setDisplayValorMeta(formattedValue);
                    } else {
                        setDisplayValorRealizado(formattedValue);
                    }

                    // Convert to number for form data (replace formatting for parsing)
                    const numericValue = parseFloat(formattedValue.replace(/\./g, '').replace(',', '.')) || 0;
                    setFormData(prev => ({ ...prev, [name]: numericValue }));
                }
            }
        } else if (['data_inicial', 'data_final'].includes(name) && type === 'date') {
            if (value) {
                const [year, month, day] = value.split('-');
                const formattedDate = `${day}-${month}-${year}`;
                setFormData(prev => ({ ...prev, [name]: formattedDate }));
            } else {
                setFormData(prev => ({ ...prev, [name]: '' }));
            }
        } else if (['desafio_percentual', 'super_meta_percentual'].includes(name)) {
            // Handle percentage inputs - ensure they're numbers between 0 and 100
            const numValue = parseInt(value, 10);
            if (!isNaN(numValue)) {
                const clampedValue = Math.min(Math.max(numValue, 0), 100);
                setFormData(prev => ({ ...prev, [name]: clampedValue }));
            }
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }

        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: null }));
        }
    };

    const handleCurrencyBlur = (fieldName) => {
        let displayValue;
        if (fieldName === 'valor_meta') {
            displayValue = displayValorMeta;
        } else {
            displayValue = displayValorRealizado;
        }

        // If the field is empty or contains invalid characters, reset to 0,00
        if (!displayValue || !/[0-9]/.test(displayValue)) {
            if (fieldName === 'valor_meta') {
                setDisplayValorMeta('0,00');
            } else {
                setDisplayValorRealizado('0,00');
            }
            setFormData(prev => ({ ...prev, [fieldName]: 0 }));
            return;
        }

        try {
            // Clean the input value
            const cleanValue = displayValue.replace(/R\$\s?/g, '').replace(/\./g, '').replace(',', '.');
            const numericValue = parseFloat(cleanValue) || 0;

            // Format for display using the imported function
            const formatted = numericValue.toLocaleString('pt-BR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });

            // Update both the display value and the form data
            if (fieldName === 'valor_meta') {
                setDisplayValorMeta(formatted);
            } else {
                setDisplayValorRealizado(formatted);
            }

            setFormData(prev => ({ ...prev, [fieldName]: numericValue }));
        } catch (error) {
            console.error('Error formatting currency value:', error);

            // In case of error, reset to 0,00
            if (fieldName === 'valor_meta') {
                setDisplayValorMeta('0,00');
            } else {
                setDisplayValorRealizado('0,00');
            }
            setFormData(prev => ({ ...prev, [fieldName]: 0 }));
        }
    };

    const validateForm = () => {
        const newErrors = {};

        if (!formData.meta_id) {
            newErrors.meta_id = 'Meta é obrigatória';
        }

        if (!formData.colaborador_id) {
            newErrors.colaborador_id = 'Colaborador é obrigatório';
        }

        if (isNaN(parseFloat(formData.valor_meta)) || parseFloat(formData.valor_meta) < 0) {
            newErrors.valor_meta = 'Valor da meta deve ser um número positivo';
        }



        if (isNaN(parseInt(formData.desafio_percentual)) || parseInt(formData.desafio_percentual) < 0 || parseInt(formData.desafio_percentual) > 100) {
            newErrors.desafio_percentual = 'Percentual de desafio deve ser entre 0 e 100';
        }

        if (isNaN(parseInt(formData.super_meta_percentual)) || parseInt(formData.super_meta_percentual) < 0 || parseInt(formData.super_meta_percentual) > 100) {
            newErrors.super_meta_percentual = 'Percentual de super meta deve ser entre 0 e 100';
        }

        if (!formData.data_inicial) {
            newErrors.data_inicial = 'Data inicial é obrigatória';
        }

        if (!formData.data_final) {
            newErrors.data_final = 'Data final é obrigatória';
        }

        const startDate = new Date(formatDateForBackend(formData.data_inicial));
        const endDate = new Date(formatDateForBackend(formData.data_final));

        if (startDate > endDate) {
            newErrors.data_final = 'Data final deve ser posterior à data inicial';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Check if user can edit this meta
        if (metaIndividualId && !canEditThisMeta()) {
            toast.warning('Você não tem permissão para editar esta meta individual');
            onClose();
            return;
        }

        if (!validateForm()) {
            return;
        }

        if (metaIndividualId && !hasDataChanged()) {
            toast.info('Nenhuma alteração detectada');
            onClose();
            return;
        }

        // Add check for duplicate meta assignment only for new records
        if (!metaIndividualId && metasIndividuais) {
            // Check if this user already has this meta assigned using the data from the hook
            const existingMeta = metasIndividuais.find(
                meta => meta.meta_id === formData.meta_id &&
                    meta.colaborador_id === formData.colaborador_id
            );

            if (existingMeta) {
                toast.error('Este colaborador já possui esta meta atribuída', errorToastObject);
                setErrors(prev => ({
                    ...prev,
                    colaborador_id: 'Este colaborador já possui esta meta atribuída'
                }));
                return;
            }
        }

        const dataToSubmit = {
            id: formData.id,
            meta: formData.meta_id,
            colaborador: formData.colaborador_id,
            data_inicial: formatDateForBackend(formData.data_inicial),
            data_final: formatDateForBackend(formData.data_final),
            valor_meta: (formData.valor_meta).toString(),
            valor_realizado: (formData.valor_realizado).toString(),
            desafio_percentual: formData.desafio_percentual,
            super_meta_percentual: formData.super_meta_percentual,
            ativo: formData.ativo
        };

        try {
            let result;
            if (metaIndividualId) {
                // Use updateMetaIndividualWithParent instead of updateMetaIndividual
                result = await updateMetaIndividualWithParent(dataToSubmit);
            } else {
                result = await createMetaIndividual(dataToSubmit);
            }

            // Check if orphan sales were found
            if (result && (result.orphanSalesFound || result.orphanSalesCount > 0)) {
                setSavedMetaIndividual(result);
                setShowOrphanSalesModal(true);
            } else {
                // Simply call onSave without any assumptions about what it does
                if (typeof onSave === 'function') {
                    onSave();
                }
                onClose();
            }
        } catch (error) {
            console.error('Failed to save meta individual:', error);

            // Check if the error message indicates a duplicate
            if (error.response?.data?.message?.includes('already exists') ||
                error.response?.data?.message?.includes('já existe')) {
                toast.error('Este colaborador já possui esta meta atribuída', errorToastObject);
                setErrors(prev => ({
                    ...prev,
                    colaborador_id: 'Este colaborador já possui esta meta atribuída'
                }));
            } else {
                toast.error(error.response?.data?.message || 'Falha ao salvar meta individual', errorToastObject);
            }
        }
    };

    // Handle orphan sales modal
    const handleOrphanSalesLinked = () => {
        // Refresh the meta individual data
        if (typeof onSave === 'function') {
            onSave();
        }
        
        setShowOrphanSalesModal(false);
        setSavedMetaIndividual(null);
        onClose();
    };

    const handleOrphanSalesModalClose = () => {
        setShowOrphanSalesModal(false);
        
        // Still call onSave and close the main modal even if user didn't link orphan sales
        if (typeof onSave === 'function') {
            onSave();
        }
        onClose();
    };



    // Handle close with toast confirmation if there are unsaved changes
    const handleClose = () => {
        if (hasDataChanged()) {
            toast.info(
                <div>
                    <p>Há alterações não salvas. Deseja realmente sair?</p>
                    <div className="flex justify-end gap-2 mt-2">
                        <button
                            className="btn btn-xs btn-outline"
                            onClick={() => toast.dismiss()}
                        >
                            Cancelar
                        </button>
                        <button
                            className="btn btn-xs btn-warning"
                            onClick={() => {
                                toast.dismiss();
                                onClose();
                            }}
                        >
                            Sair sem salvar
                        </button>
                    </div>
                </div>,
                {
                    autoClose: false,
                    closeButton: false,
                    closeOnClick: false,
                    draggable: false
                }
            );
        } else {
            onClose();
        }
    };

    if (!isOpen) return null;

    return (
        <dialog open={isOpen} className="modal modal-middle">
            <div className="modal-box max-w-md mx-4 my-8 max-h-[90vh] overflow-y-auto">
                <div className="p-3">
                    <div className="flex justify-between items-center mb-3">
                        <h3 className="text-base font-bold">
                            {metaIndividualId ? 'Editar Meta Individual' : 'Nova Meta Individual'}
                        </h3>
                        <button
                            onClick={handleClose}
                            className="btn btn-xs btn-circle btn-ghost"
                        >
                            <FaTimes />
                        </button>
                    </div>

                    {isLoading ? (
                        <Loading />
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-2">
                            {/* Loja Filter - Show if user can view all stores */}
                            {canViewAllStores && (
                                <div className="form-control">
                                    <label className="label py-0">
                                        <span className="label-text text-xs">Loja</span>
                                    </label>
                                    <select
                                        value={selectedLoja}
                                        onChange={(e) => setSelectedLoja(e.target.value)}
                                        className="select select-bordered select-xs w-full"
                                    >
                                        <option value="">Todas as Lojas</option>
                                        {lojas.map(loja => (
                                            <option key={loja.id} value={loja.id}>
                                                {loja.nome}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            {/* Meta */}
                            <div className="form-control">
                                <label className="label py-0">
                                    <span className="label-text text-xs">Meta*</span>
                                </label>
                                <select
                                    name="meta_id"
                                    value={formData.meta_id}
                                    onChange={handleChange}
                                    className={`select select-bordered select-xs w-full ${errors.meta_id ? 'select-error' : ''}`}
                                >
                                    <option value="">Selecione uma meta</option>
                                    {Array.isArray(activeMetas) && activeMetas.map(meta => (
                                        <option key={meta.id} value={meta.id}>{meta.nome}</option>
                                    ))}
                                </select>
                                {errors.meta_id && <span className="text-error text-xs mt-1">{errors.meta_id}</span>}
                                
                                {/* Nova Meta Button */}
                                <button
                                    type="button"
                                    onClick={handleOpenMetaModal}
                                    className="btn btn-xs btn-soft btn-primary"
                                    title="Criar nova meta"
                                >
                                    <FaPlus size={8} />
                                    Nova Meta
                                </button>
                            </div>

                            {/* Colaborador */}
                            <div className="form-control">
                                <label className="label py-0">
                                    <span className="label-text text-xs">Colaborador*</span>
                                </label>
                                <select
                                    name="colaborador_id"
                                    value={formData.colaborador_id}
                                    onChange={handleChange}
                                    className={`select select-bordered select-xs w-full ${errors.colaborador_id ? 'select-error' : ''}`}
                                    disabled={metaIndividualId}
                                >
                                    <option value="">Selecione um colaborador</option>
                                    {Array.isArray(availableColaboradores) && availableColaboradores.map(colaborador => (
                                        <option key={colaborador.id} value={colaborador.id}>
                                            {colaborador.username || colaborador.email}
                                        </option>
                                    ))}
                                </select>
                                {errors.colaborador_id && <span className="text-error text-xs mt-1">{errors.colaborador_id}</span>}
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                            {/* Valor Meta */}
                            <div className="form-control">
                            <label className="label py-0">
                            <span className="label-text text-xs">Valor Meta*</span>
                            </label>
                            <div className="relative">
                            <span className="absolute left-2 top-1/2 transform -translate-y-1/2 text-xs">R$</span>
                            <input
                            type="text"
                            name="valor_meta"
                            value={displayValorMeta}
                            onChange={handleChange}
                            onBlur={() => handleCurrencyBlur('valor_meta')}
                            className={`input input-bordered input-xs w-full pl-6 ${errors.valor_meta ? 'input-error' : ''}`}
                            placeholder="0,00"
                            />
                            </div>
                            {errors.valor_meta && <span className="text-error text-xs mt-1">{errors.valor_meta}</span>}
                            </div>

                            {/* Valor Realizado - Read Only Display */}
                            <div className="form-control">
                            <label className="label py-0">
                            <span className="label-text text-xs">Realizado</span>
                            </label>
                            <div className="bg-base-200 rounded p-2 flex items-center gap-2">
                            <FaMoneyBillWave className="text-success text-xs" />
                            <span className="text-xs font-bold">
                            R$ {typeof formData.valor_realizado === 'number'
                            ? formatCurrency(formData.valor_realizado)
                            : formData.valor_realizado || '0,00'}
                            </span>
                            </div>
                            </div>
                            </div>

                            {/* Botão e Texto de Vendas - Linha Separada */}
                            {metaIndividualId && (
                            <div className="form-control text-center">
                            <button
                            type="button"
                            onClick={() => {
                            navigate(`/home/historico-vendas-individual?metaId=${metaIndividualId}`);
                            }}
                            className="btn btn-xs btn-outline"
                            title="Gerenciar Histórico de Vendas"
                            >
                                📈 Vendas
                            </button>
                            <div className="text-xs text-gray-500 mt-1">
                                    💡 Use o botão "Vendas" para gerenciar o histórico de vendas diárias
                                    </div>
                                </div>
                            )}

                            

                            <div className="grid grid-cols-2 gap-2">
                                {/* Desafio Percentual */}
                                <div className="form-control">
                                    <label className="label py-0">
                                        <span className="label-text text-xs">% Desafio*</span>
                                    </label>
                                    <div className="relative">
                                        <input
                                            type="number"
                                            name="desafio_percentual"
                                            value={formData.desafio_percentual}
                                            onChange={handleChange}
                                            min="0"
                                            max="100"
                                            className={`input input-bordered input-xs w-full pr-6 ${errors.desafio_percentual ? 'input-error' : ''}`}
                                            placeholder="30"
                                        />
                                        <span className="absolute right-2 top-1/2 transform -translate-y-1/2 text-xs">%</span>
                                    </div>
                                    {errors.desafio_percentual && <span className="text-error text-xs mt-1">{errors.desafio_percentual}</span>}
                                </div>

                                {/* Super Meta Percentual */}
                                <div className="form-control">
                                    <label className="label py-0">
                                        <span className="label-text text-xs">% Super Meta*</span>
                                    </label>
                                    <div className="relative">
                                        <input
                                            type="number"
                                            name="super_meta_percentual"
                                            value={formData.super_meta_percentual}
                                            onChange={handleChange}
                                            min="0"
                                            max="100"
                                            className={`input input-bordered input-xs w-full pr-6 ${errors.super_meta_percentual ? 'input-error' : ''}`}
                                            placeholder="50"
                                        />
                                        <span className="absolute right-2 top-1/2 transform -translate-y-1/2 text-xs">%</span>
                                    </div>
                                    {errors.super_meta_percentual && <span className="text-error text-xs mt-1">{errors.super_meta_percentual}</span>}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                {/* Data Inicial */}
                                <div className="form-control">
                                    <label className="label py-0">
                                        <span className="label-text text-xs">Data Inicial*</span>
                                    </label>
                                    <input
                                        type="date"
                                        name="data_inicial"
                                        value={formatDateForDateInput(formData.data_inicial)}
                                        onChange={handleChange}
                                        className={`input input-bordered input-xs w-full ${errors.data_inicial ? 'input-error' : ''}`}
                                    />
                                    {errors.data_inicial && <span className="text-error text-xs mt-1">{errors.data_inicial}</span>}
                                </div>

                                {/* Data Final */}
                                <div className="form-control">
                                    <label className="label py-0">
                                        <span className="label-text text-xs">Data Final*</span>
                                    </label>
                                    <input
                                        type="date"
                                        name="data_final"
                                        value={formatDateForDateInput(formData.data_final)}
                                        onChange={handleChange}
                                        className={`input input-bordered input-xs w-full ${errors.data_final ? 'input-error' : ''}`}
                                    />
                                    {errors.data_final && <span className="text-error text-xs mt-1">{errors.data_final}</span>}
                                </div>
                            </div>

                            {/* Status (Ativo/Inativo) */}
                            <div className="form-control">
                                <label className="label cursor-pointer justify-start gap-2 py-1">
                                    <input
                                        type="checkbox"
                                        name="ativo"
                                        checked={formData.ativo}
                                        onChange={handleChange}
                                        className="checkbox checkbox-xs checkbox-success"
                                    />
                                    <span className="label-text text-xs">Meta Ativa</span>
                                </label>
                            </div>

                            <div className="flex justify-end gap-2 mt-3">
                                <button
                                    type="button"
                                    onClick={handleClose}
                                    className="btn btn-xs btn-outline"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    className="btn btn-xs btn-primary"
                                    disabled={isLoading}
                                >
                                    <FaSave className="mr-1" />
                                    {isLoading ? 'Salvando...' : 'Salvar'}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>

            <form method="dialog" className="modal-backdrop">
                <button onClick={handleClose}>close</button>
            </form>
            
            {/* Orphan Sales Linking Modal */}
            {showOrphanSalesModal && savedMetaIndividual && (
                <OrphanSalesLinkingModal
                    isOpen={showOrphanSalesModal}
                    onClose={handleOrphanSalesModalClose}
                    metaIndividual={savedMetaIndividual}
                    colaboradorId={formData.colaborador_id}
                    onLinkingComplete={handleOrphanSalesLinked}
                />
            )}
            
            {/* MetaModal */}
            {isMetaModalOpen && (
                <MetaModal
                    isOpen={isMetaModalOpen}
                    onClose={() => setIsMetaModalOpen(false)}
                    metaId={null}
                    meta={null}
                    onSave={() => {
                        setIsMetaModalOpen(false);
                        toast.success('Meta criada com sucesso!');
                        // Force parent refresh to update metas list
                        if (typeof onSave === 'function') {
                            onSave();
                        }
                    }}
                />
            )}
        </dialog>
    );
}

