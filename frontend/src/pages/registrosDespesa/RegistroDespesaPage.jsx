import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { FaPlus, FaChevronDown, FaChevronRight, FaEdit, FaTrash, FaFilter, FaTimes } from 'react-icons/fa';
import Loading from '../../components/Loading';
import RegistroDespesaModal from '../../components/modal/RegistroDespesaModal';
import DeleteModal from '../../components/modal/DeleteModal';
import { useRegistroDespesa } from '../../hooks/useRegistroDespesa';
import { useLojas } from '../../hooks/useLojas';
import { useCategoriaDespesa } from '../../hooks/useCategoriaDespesa';
import { useTipoDespesa } from '../../hooks/useTipoDespesa';
import { usePermissions } from '../../hooks/usePermissions';
import { formatCurrency, formatCurrencyForDisplay, formatDateForDisplay, parseCurrencyForBackend } from '../../utils/formattDateCurrency';
import { useDebounce } from '../../hooks/useDebounce';
import { toast } from 'react-toastify';

export default function RegistroDespesaPage() {
    // Custom hooks
    const { user, checkPermission } = usePermissions();
    const {
        registrosDespesa,
        isLoading,
        deleteRegistroDespesa,
        refetchRegistrosDespesa,
        filterRegistrosDespesa
    } = useRegistroDespesa();
    const { lojas } = useLojas();
    const { categoriasDespesa } = useCategoriaDespesa();
    const { tiposDespesa } = useTipoDespesa();

    // Filters state
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedLoja, setSelectedLoja] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [showFilters, setShowFilters] = useState(false);

    // UI state
    const [expandedGroups, setExpandedGroups] = useState({});

    // Modal states
    const [modalOpen, setModalOpen] = useState(false);
    const [modalData, setModalData] = useState(null);

    // Delete modal states
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [deleteModalData, setDeleteModalData] = useState(null);
    const [multiDeleteModalOpen, setMultiDeleteModalOpen] = useState(false);
    const [multiDeleteData, setMultiDeleteData] = useState([]);

    // Set default date range to current month
    /*  const today = new Date().toISOString().split('T')[0];
     useEffect(() => {
         const now = new Date();
         const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
         setStartDate(firstDay.toISOString().split('T')[0]);
         setEndDate(today);
     }, [today]); */
    const today = new Date().toISOString().split('T')[0];
    useEffect(() => {
        // Don't set default dates - leave them empty to show all records
        setStartDate('');
        setEndDate('');
    }, []);

    // Debounced search - properly implemented
    const debouncedSearch = useDebounce((value) => {
        setSearchQuery(value);
    }, 300);

    // Group registros by date and loja
    // Group registros by date and loja
    const groupedData = useMemo(() => {
        if (!registrosDespesa) return [];

        // Start with all records
        let filtered = [...registrosDespesa];

        // Apply search filter if provided
        if (searchQuery.trim()) {
            filtered = filterRegistrosDespesa(searchQuery);
        }

        // Apply date filter ONLY if both dates are provided
        if (startDate && endDate) {
            const start = new Date(startDate);
            start.setHours(0, 0, 0, 0); // Start of day

            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999); // End of day

            filtered = filtered.filter(registro => {
                // Ensure we're working with a Date object
                const registroDate = new Date(registro.data);
                return registroDate >= start && registroDate <= end;
            });
        }

        // Apply loja filter if selected
        if (selectedLoja) {
            filtered = filtered.filter(registro =>
                registro.lojaId === selectedLoja || registro.loja?.id === selectedLoja
            );
        }

        // Group by date and loja
        const grouped = filtered.reduce((acc, registro) => {
            // Format date for display and grouping
            const dateObj = new Date(registro.data);
            const date = formatDateForDisplay(dateObj);

            const lojaId = registro.lojaId || registro.loja?.id;
            const lojaNome = registro.loja?.nome || 'Loja Desconhecida';
            const key = `${date}-${lojaId}`;

            if (!acc[key]) {
                acc[key] = {
                    id: key,
                    date,
                    lojaId,
                    lojaNome,
                    registros: []
                };
            }

            // Add registro to the group
            acc[key].registros.push(registro);
            return acc;
        }, {});

        // Sort by date (newest first)
        return Object.values(grouped).sort((a, b) => {
            // Parse dates for comparison
            const dateA = new Date(a.registros[0].data);
            const dateB = new Date(b.registros[0].data);
            return dateB - dateA;
        });
    }, [registrosDespesa, searchQuery, startDate, endDate, selectedLoja, filterRegistrosDespesa]);


    // Calculate totals for each group
    const groupTotals = useMemo(() => {
        return groupedData.map(group => {
            // Calculate total with proper decimal handling
            const total = group.registros.reduce((sum, registro) => {
                // Handle both string and number values
                const valorAsNumber = typeof registro.valor === 'string'
                    ? parseCurrencyForBackend(registro.valor)
                    : registro.valor;

                // Convert to cents to avoid floating point issues
                const valorInCents = Math.round((valorAsNumber || 0) * 100);
                return sum + valorInCents;
            }, 0) / 100; // Convert back from cents

            return {
                ...group,
                total
            };
        });
    }, [groupedData]);

    // Toggle expanded state for a group
    const toggleGroup = useCallback((groupId) => {
        setExpandedGroups(prev => ({ ...prev, [groupId]: !prev[groupId] }));
    }, []);

    // Reset filters - properly implemented
    const resetFilters = useCallback(() => {
        setSearchQuery('');
        setSelectedLoja('');

        const now = new Date();
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        setStartDate(firstDay.toISOString().split('T')[0]);
        setEndDate(today);

        // Reset search input if it's a controlled component
        const searchInput = document.querySelector('input[placeholder="Buscar..."]');
        if (searchInput) searchInput.value = '';
    }, [today]);

    // HANDLERS FOR MODALS

    // Open modal for new registro
    const handleNewRegistro = useCallback(() => {
        if (!checkPermission(['CREATE_DESPESA', 'ADMIN', 'GERENCIAR_DESPESAS'])) {
            toast.warning('Você não tem permissão para criar despesas');
            return;
        }

        setModalData(null);
        setModalOpen(true);
    }, [checkPermission]);

    // Open modal for editing a registro
    // Open modal for editing a registro
    const handleEditRegistro = useCallback((registro) => {
        if (!checkPermission(['EDIT_DESPESA', 'ADMIN', 'GERENCIAR_DESPESAS'])) {
            toast.warning('Você não tem permissão para editar despesas');
            return;
        }

        // Format the data properly before passing to modal
        const formattedRegistro = {
            ...registro,
            // Ensure these fields are properly set for the modal
            id: registro.id,
            tipo_despesa_id: registro.tipoDespesa?.id || registro.tipo_despesa_id,
            categoria_despesa_id: registro.categoriaDespesa?.id || registro.categoria_despesa_id,
            loja_id: registro.loja?.id || registro.loja_id,
            // Make sure valor is a number
            valor: typeof registro.valor === 'string'
                ? parseFloat(registro.valor.replace(/\./g, '').replace(',', '.'))
                : registro.valor
        };

        setModalData(formattedRegistro);
        setModalOpen(true);
    }, [checkPermission]);

    // Open modal for batch editing - FIXED
    const handleBatchEdit = useCallback((group) => {
        if (!checkPermission(['EDIT_DESPESA', 'ADMIN', 'GERENCIAR_DESPESAS'])) {
            toast.warning('Você não tem permissão para editar despesas');
            return;
        }

        // Format the data in a way that the modal component can understand
        setModalData({
            // This signals to use the multiple entries mode
            batchEdit: true,
            // Pre-populate with the group's registros
            initialRegistros: group.registros.map(registro => ({
                ...registro,
                // Ensure these fields are properly set for the modal
                tipo_despesa_id: registro.tipoDespesa?.id || registro.tipo_despesa_id,
                categoria_despesa_id: registro.categoriaDespesa?.id || registro.categoria_despesa_id,
                loja_id: registro.loja?.id || registro.loja_id,
                // Format the display value for the modal
                displayValue: registro.valor.toLocaleString('pt-BR', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                })
            })),
            // Include metadata about the group
            date: group.date,
            lojaId: group.lojaId,
            lojaNome: group.lojaNome
        });
        setModalOpen(true);
    }, [checkPermission]);

    // Close modal
    const handleCloseModal = useCallback((refresh = false) => {
        setModalOpen(false);
        setModalData(null);

        if (refresh) {
            refetchRegistrosDespesa();
        }
    }, [refetchRegistrosDespesa]);

    // HANDLERS FOR DELETE

    // Open delete modal for single registro
    const handleDeleteClick = useCallback((registro) => {
        if (!checkPermission(['DELETE_DESPESA', 'ADMIN', 'GERENCIAR_DESPESAS'])) {
            toast.warning('Você não tem permissão para excluir despesas');
            return;
        }

        setDeleteModalData(registro);
        setDeleteModalOpen(true);
    }, [checkPermission]);

    // Open delete modal for multiple registros
    const handleMultiDeleteClick = useCallback((group) => {
        if (!checkPermission(['DELETE_DESPESA', 'ADMIN', 'GERENCIAR_DESPESAS'])) {
            toast.warning('Você não tem permissão para excluir despesas');
            return;
        }

        setMultiDeleteData(group.registros);
        setMultiDeleteModalOpen(true);
    }, [checkPermission]);

    // Confirm single delete
    const confirmDelete = async () => {
        if (!deleteModalData) return;

        try {
            await deleteRegistroDespesa(deleteModalData.id);
            toast.success('Registro de despesa excluído com sucesso');
            setDeleteModalOpen(false);
            setDeleteModalData(null);
            refetchRegistrosDespesa();
        } catch (error) {
            console.error('Error deleting registro despesa:', error);
            toast.error('Erro ao excluir registro de despesa');
        }
    };

    // Confirm multiple delete
    const confirmMultiDelete = async () => {
        if (!multiDeleteData.length) return;

        try {
            // Show loading toast
            const loadingToast = toast.loading(`Excluindo ${multiDeleteData.length} registros...`);

            // Process deletions in batches to avoid overwhelming the server
            const batchSize = 5;
            for (let i = 0; i < multiDeleteData.length; i += batchSize) {
                const batch = multiDeleteData.slice(i, i + batchSize);
                await Promise.all(batch.map(registro => deleteRegistroDespesa(registro.id)));
            }

            // Update toast to success
            toast.update(loadingToast, {
                render: `${multiDeleteData.length} registros de despesa excluídos com sucesso`,
                type: "success",
                isLoading: false,
                autoClose: 3000
            });

            setMultiDeleteModalOpen(false);
            setMultiDeleteData([]);
            refetchRegistrosDespesa();
        } catch (error) {
            console.error('Error deleting multiple registros despesa:', error);
            toast.error('Erro ao excluir registros de despesa');
        }
    };

    // Permission checks
    const canCreate = checkPermission(['CREATE_DESPESA', 'ADMIN', 'GERENCIAR_DESPESAS']);
    const canEdit = checkPermission(['EDIT_DESPESA', 'ADMIN', 'GERENCIAR_DESPESAS']);
    const canDelete = checkPermission(['DELETE_DESPESA', 'ADMIN', 'GERENCIAR_DESPESAS']);

    // Calculate grand total for all filtered records
    const grandTotal = useMemo(() => {
        // Use cents-based calculation for precision
        const totalInCents = groupTotals.reduce((sum, group) => {
            return sum + Math.round(group.total * 100);
        }, 0);

        return totalInCents / 100;
    }, [groupTotals]);

    return (
        <div className="p-2 md:p-4 max-w-screen-lg mx-auto">
            <h2 className="text-xl md:text-2xl font-bold my-3 text-center">Registros de Despesas</h2>

            {/* Action Buttons */}
            <div className="w-full max-w-6xl mb-4">
                <div className="flex flex-wrap gap-2 justify-center">
                    <button
                        onClick={handleNewRegistro}
                        className={`btn btn-sm ${canCreate ? 'btn-outline' : 'btn-disabled'}`}
                        disabled={!canCreate}
                    >
                        <FaPlus className="mr-1" /> Nova
                    </button>

                    <button
                        onClick={() => setShowFilters(!showFilters)}
                        className={`btn btn-sm ${showFilters ? 'btn-active' : 'btn-outline'}`}
                    >
                        <FaFilter className="mr-1" /> {showFilters ? 'Ocultar' : 'Filtros'}
                    </button>
                </div>
            </div>

            {/* Filters */}
            {showFilters && (
                <div className="bg-base-200 p-2 rounded-lg mb-3">
                    <div className="flex justify-between items-center mb-1">
                        <h3 className="text-sm font-medium">Filtros</h3>
                        <button
                            className="btn btn-xs btn-ghost"
                            onClick={resetFilters}
                        >
                            <FaTimes className="mr-1" /> Limpar
                        </button>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                        <div className="form-control">
                            <label className="label py-0">
                                <span className="label-text text-xs">Data Inicial</span>
                            </label>
                            <input
                                type="date"
                                className="input input-bordered input-xs md:input-sm w-full"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                            />
                        </div>

                        <div className="form-control">
                            <label className="label py-0">
                                <span className="label-text text-xs">Data Final</span>
                            </label>
                            <input
                                type="date"
                                className="input input-bordered input-xs md:input-sm w-full"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                            />
                        </div>

                        <div className="form-control">
                            <label className="label py-0">
                                <span className="label-text text-xs">Loja</span>
                            </label>
                            <select
                                className="select select-bordered select-xs md:select-sm w-full"
                                value={selectedLoja}
                                onChange={(e) => setSelectedLoja(e.target.value)}
                            >
                                <option value="">Todas</option>
                                {lojas.map(loja => (
                                    <option key={loja.id} value={loja.id}>{loja.nome}</option>

                                ))}
                            </select>
                        </div>

                        <div className="form-control">
                            <label className="label py-0">
                                <span className="label-text text-xs">Busca</span>
                            </label>
                            <input
                                type="text"
                                placeholder="Buscar..."
                                className="input input-bordered input-xs md:input-sm w-full"
                                onChange={(e) => debouncedSearch(e.target.value)}
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* Results Summary - Enhanced with card */}
            <div className="card bg-base-100 shadow-sm p-2 mb-3">
                <div className="flex justify-between items-center">
                    <div>
                        <span className="text-xs text-gray-500">Grupos: </span>
                        <span className="text-xs font-medium">{groupTotals.length}</span>
                    </div>
                    <div>
                        <span className="text-xs text-gray-500">Total: </span>
                        <span className="text-sm font-bold text-primary">{formatCurrencyForDisplay(grandTotal)}</span>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            {isLoading ? (
                <Loading />
            ) : (
                <div className="space-y-2">
                    {groupTotals.length > 0 ? (
                        groupTotals.map(group => (
                            <div key={group.id} className="card bg-base-100 shadow-sm">
                                <div className="p-2">
                                    {/* Group Header */}
                                    <div className="flex justify-between items-center">
                                        <div
                                            className="flex items-center gap-1 cursor-pointer flex-grow hover:bg-base-200 p-1 rounded-md transition-colors duration-200"
                                            onClick={() => toggleGroup(group.id)}
                                        >
                                            {expandedGroups[group.id] ?
                                                <FaChevronDown className="text-primary" /> :
                                                <FaChevronRight className="text-primary" />
                                            }
                                            <div>
                                                <h3 className="text-sm font-medium">{group.date}</h3>
                                                <p className="text-xs text-gray-500">{group.lojaNome}</p>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-sm md:text-base">
                                                {formatCurrencyForDisplay(group.total)}
                                            </span>

                                            <div className="flex gap-1">
                                                {/* Batch Edit button */}
                                                {canEdit && (
                                                    <button
                                                        className="btn btn-xs btn-ghost text-primary"
                                                        onClick={() => handleBatchEdit(group)}
                                                        title="Editar todos"
                                                    >
                                                        <FaEdit />
                                                    </button>
                                                )}

                                                {/* Batch Delete button */}
                                                {canDelete && (
                                                    <button
                                                        className="btn btn-xs btn-ghost text-error"
                                                        onClick={() => handleMultiDeleteClick(group)}
                                                        title="Excluir todos"
                                                    >
                                                        <FaTrash />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Expanded Content - Individual Registros */}
                                    {expandedGroups[group.id] && (
                                        <div className="mt-2">
                                            <div className="divider my-1"></div>
                                            {/* Added more left padding with ml-6 to the table container */}
                                            <div className="overflow-x-auto w-full ml-8">
                                                <table className="table table-xs w-full">
                                                    <thead>
                                                        <tr>
                                                            <th className="text-xs">Descrição</th>
                                                            <th className="text-xs">Valor</th>
                                                            <th className="text-xs hidden md:table-cell">Categoria</th>
                                                            <th className="text-xs hidden md:table-cell">Tipo</th>
                                                            <th className="text-xs">Ações</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {group.registros.map(registro => (
                                                            <tr
                                                                key={registro.id}
                                                                className="hover:bg-base-200 transition-colors duration-200"
                                                                onDoubleClick={() => canEdit && handleEditRegistro(registro)}
                                                            >
                                                                <td className="max-w-[120px] md:max-w-[200px] truncate">
                                                                    <div className="font-medium">{registro.descricao}</div>
                                                                    <div className="text-xs text-gray-500 md:hidden">
                                                                        {registro.categoriaDespesa?.nome || '-'} / {registro.tipoDespesa?.nome || '-'}
                                                                    </div>
                                                                </td>
                                                                <td>{formatCurrency(registro.valor)}</td>
                                                                <td className="hidden md:table-cell">{registro.categoriaDespesa?.nome || '-'}</td>
                                                                <td className="hidden md:table-cell">{registro.tipoDespesa?.nome || '-'}</td>
                                                                <td>
                                                                    <div className="flex gap-1">
                                                                        {canEdit && (
                                                                            <button
                                                                                className="btn btn-xs btn-ghost"
                                                                                onClick={() => handleEditRegistro(registro)}
                                                                                title="Editar"
                                                                            >
                                                                                <FaEdit />
                                                                            </button>
                                                                        )}
                                                                        {canDelete && (
                                                                            <button
                                                                                className="btn btn-xs btn-ghost text-error"
                                                                                onClick={() => handleDeleteClick(registro)}
                                                                                title="Excluir"
                                                                            >
                                                                                <FaTrash />
                                                                            </button>
                                                                        )}
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="text-center py-6">
                            <p className="text-gray-500">Nenhum registro de despesa encontrado</p>
                        </div>
                    )}
                </div>
            )}

            {/* Edit Modal - Updated to handle both single and batch editing */}
            {modalOpen && (
                 <RegistroDespesaModal
                 isOpen={modalOpen}
                 onClose={() => handleCloseModal(false)}
                 registroDespesa={modalData && !modalData.batchEdit ? modalData : null}
                 multipleEntries={modalData?.batchEdit || false}
                 initialRegistros={modalData?.batchEdit ? modalData.initialRegistros : []}
                 onSave={() => handleCloseModal(true)}
                 categoriasDespesa={categoriasDespesa}
                 tiposDespesa={tiposDespesa}
                 lojas={lojas}
                 userId={user?.id}
               />
            )}

            {/* Single Delete Modal */}
            <DeleteModal
                isOpen={deleteModalOpen}
                onClose={() => setDeleteModalOpen(false)}
                onConfirm={confirmDelete}
                title="Excluir Despesa"
                message={`Tem certeza que deseja excluir a despesa "${deleteModalData?.descricao}"? Esta ação não pode ser desfeita.`}
            />

            {/* Multiple Delete Modal */}
            <DeleteModal
                isOpen={multiDeleteModalOpen}
                onClose={() => setMultiDeleteModalOpen(false)}
                onConfirm={confirmMultiDelete}
                title="Excluir Múltiplas Despesas"
                message={`Tem certeza que deseja excluir todos os ${multiDeleteData.length} registros deste dia desta loja? Esta ação não pode ser desfeita.`}
            />
        </div>
    );
}
