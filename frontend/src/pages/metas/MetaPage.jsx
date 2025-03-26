import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { FaPlus } from 'react-icons/fa';
import DataTable from '../../components/common/DataTable';
import Loading from '../../components/Loading';
import MetaModal from '../../components/modal/MetaModal';
import ConfirmationModal from '../../components/modal/ConfirmationModal';
import { useMetas } from '../../hooks/useMetas';
import { useLojas } from '../../hooks/useLojas';
import { usePermissions } from '../../hooks/usePermissions';
import { buildCurrencyColumn, buildDateColumn } from '../../utils/columnBuilder.jsx';
import { useDebounce } from '../../hooks/useDebounce';
import { instance } from '../../services/axios';
import { toast } from 'react-toastify';

export default function MetaPage() {
    // Custom hooks for data and state management
    const {
        metas,
        setMetas,
        isLoading,
        fetchMetas
        // Removed the unused deleteMeta import
    } = useMetas();

    const { lojas } = useLojas();
    const { isAdmin, capacidadesArray } = usePermissions();

    // Local state for modals
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedMetaId, setSelectedMetaId] = useState(null);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [metaToDelete, setMetaToDelete] = useState(null);
    const [metaNameToDelete, setMetaNameToDelete] = useState("");

    // Filter states
    const [filteredData, setFilteredData] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [showOnlyActive, setShowOnlyActive] = useState(false);
    const [selectedLoja, setSelectedLoja] = useState('');

    // Debounced search
    const debouncedSearch = useDebounce((query) => {
        setSearchQuery(query);
    }, 300);

    // Apply filters when dependencies change
    useEffect(() => {
        if (!metas) return;

        let result = [...metas];

        // Filter by active status if checkbox is checked
        if (showOnlyActive) {
            result = result.filter(meta => meta.ativo);
        }

        // Filter by loja
        if (selectedLoja) {
            result = result.filter(meta => meta.loja_id === selectedLoja);
        }

        // Filter by name search query
        if (searchQuery) {
            result = result.filter(meta =>
                meta.nome && meta.nome.toLowerCase().includes(searchQuery.toLowerCase())
            );
        }

        setFilteredData(result);
    }, [metas, searchQuery, showOnlyActive, selectedLoja]);

    // Enhanced checkPermission function that accepts specific capabilities
    const checkSpecificPermission = useCallback((requiredCapabilities = ['COD2']) => {
        if (isAdmin) return true; // Admin always has all permissions
        
        // Check if user has any of the required capabilities
        return requiredCapabilities.some(cap => capacidadesArray.includes(cap));
    }, [isAdmin, capacidadesArray]);

    // Optimized handleActiveChange with specific permission check
    const handleActiveChange = useCallback(async (id, ativo) => {
        // Check for UPDATE_STATUS permission specifically
        if (!checkSpecificPermission(['UPDATE_STATUS', 'COD2', 'ADMIN'])) {
            toast.warning('Você não tem permissão para alterar o status');
            return;
        }

        try {
            await instance.put('meta/update/id', {
                id,
                ativo: !ativo
            });

            // Update local state directly instead of refetching
            setMetas(prevMetas =>
                prevMetas.map(meta =>
                    meta.id === id ? { ...meta, ativo: !ativo } : meta
                )
            );

            toast.success('Status atualizado com sucesso');
        } catch (error) {
            console.error('Failed to update status:', error);
            toast.error('Falha ao atualizar status');
        }
    }, [checkSpecificPermission, setMetas]);

    // Optimized openDeleteModal with specific permission check
    const openDeleteModal = useCallback((id, nome) => {
        // Check for DELETE_META permission specifically
        if (!checkSpecificPermission(['DELETE_META', 'COD2', 'ADMIN'])) {
            toast.warning('Você não tem permissão para excluir metas');
            return;
        }

        setMetaToDelete(id);
        setMetaNameToDelete(nome);
        setIsDeleteModalOpen(true);
    }, [checkSpecificPermission]);

    // Optimized handleDeleteMeta with specific permission check
    const handleDeleteMeta = useCallback(async () => {
        // Check for DELETE_META permission specifically
        if (!checkSpecificPermission(['DELETE_META', 'COD2', 'ADMIN'])) {
            toast.warning('Você não tem permissão para excluir metas');
            return false;
        }

        try {
            await instance.delete('meta/delete/id', { data: { id: metaToDelete } });

            // Update local state directly
            setMetas(prevMetas =>
                prevMetas.filter(meta => meta.id !== metaToDelete)
            );

            toast.success('Meta excluída com sucesso');
            setIsDeleteModalOpen(false);
            return true;
        } catch (error) {
            console.error('Failed to delete meta:', error);
            toast.error('Falha ao excluir meta');
            return false;
        }
    }, [metaToDelete, checkSpecificPermission, setMetas]);

    // Row click handler with specific permission check
    const handleRowClick = useCallback((row) => {
        // Check for VIEW_META_DETAILS permission specifically
        if (!checkSpecificPermission(['VIEW_META_DETAILS', 'EDIT_META', 'COD2', 'ADMIN'])) {
            toast.warning('Você não tem permissão para visualizar detalhes de metas');
            return;
        }
        
        setSelectedMetaId(row.id);
        setIsModalOpen(true);
    }, [checkSpecificPermission]);

    // New meta handler with specific permission check
    const handleNewMeta = useCallback(() => {
        // Check for CREATE_META permission specifically
        if (!checkSpecificPermission(['CREATE_META', 'COD2', 'ADMIN'])) {
            toast.warning('Você não tem permissão para criar metas');
            return;
        }
        
        setSelectedMetaId(null);
        setIsModalOpen(true);
    }, [checkSpecificPermission]);

    // Edit meta handler with specific permission check
    const handleEditMeta = useCallback((id) => {
        // Check for EDIT_META permission specifically
        if (!checkSpecificPermission(['EDIT_META', 'COD2', 'ADMIN'])) {
            toast.warning('Você não tem permissão para editar metas');
            return;
        }
        
        setSelectedMetaId(id);
        setIsModalOpen(true);
    }, [checkSpecificPermission]);

    const handleCloseModal = useCallback(() => {
        setIsModalOpen(false);
        setSelectedMetaId(null);
    }, []);

    const handleSaveMeta = useCallback(() => {
        fetchMetas(); // For creates/updates, we still fetch all data to get the new/updated item
        setIsModalOpen(false);
    }, [fetchMetas]);

    const handleSearchChange = (e) => {
        debouncedSearch(e.target.value);
    };

    // Define columns directly in the component using column builders
    const columns = useMemo(() => {
        if (!metas || !metas.length) return [];

        // Define base columns explicitly
        const baseColumns = [
            {
                header: 'Nome',
                accessor: 'nome',
                className: 'min-w-[150px]',
                render: (row) => row.nome
            }
        ];

        // Add specialized columns using column builders
        const specializedColumns = [
            buildCurrencyColumn('valor', 'Valor'),
            buildDateColumn('data_inicial', 'Data Inicial'),
            buildDateColumn('data_final', 'Data Final'),
            {
                header: 'Loja',
                accessor: 'loja_nome',
                className: 'min-w-[120px]',
                render: (row) => row.loja?.nome || '-'
            }
        ];

        return [...baseColumns, ...specializedColumns];
    }, [metas]);

    // Define enhanced permission options with action-specific capabilities
    const permissionOptions = {
        isAdmin,
        userCapabilities: capacidadesArray,
        requiredCapabilities: ['COD2', 'ADMIN'],
        // Add specific capabilities for each action type
        actionCapabilities: {
            edit: ['EDIT_META', 'COD2', 'ADMIN'],
            delete: ['DELETE_META', 'COD2', 'ADMIN'],
            status: ['UPDATE_STATUS', 'COD2', 'ADMIN']
        }
    };

    // Check if user has permission to create new metas
    const canCreateMeta = checkSpecificPermission(['CREATE_META', 'COD2', 'ADMIN']);

    return (
        <div className="flex flex-col items-center justify-center mt-4 my-4">
            <h2 className="text-2xl font-bold my-4">Metas</h2>

            <button
                onClick={handleNewMeta}
                className="btn btn-primary mb-4 md:mb-0 bg-base-200 border-white hover:bg-white hover:border-base-200 hover:text-base-200"
                disabled={!canCreateMeta}
            >
                <FaPlus className="mr-2" />
                Nova Meta
            </button>

            {/* Custom Filter Section */}
            <div className="w-full max-w-6xl px-4 mb-4">
                <div className="flex flex-wrap gap-4 items-center justify-center bg-base-200 p-4 rounded-lg">
                    {/* Search by Name Only */}
                    <div className="form-control">
                        <input
                            type="text"
                            placeholder="Pesquisar por nome..."
                            className="input input-bordered min-w-[200px] w-auto"
                            onChange={handleSearchChange}
                        />
                    </div>

                    {/* Loja Dropdown */}
                    <div className="form-control">
                        <select
                            className="select select-bordered min-w-[150px] w-auto"
                            value={selectedLoja}
                            onChange={(e) => setSelectedLoja(e.target.value)}
                        >
                            <option value="">Todas as Lojas</option>
                            {lojas.map(loja => (
                                <option key={loja.id} value={loja.id}>
                                    {loja.nome}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Status Checkbox */}
                    <div className="form-control">
                        <label className="label cursor-pointer gap-2">
                            <span className="label-text">Mostrar apenas ativas</span>
                            <input
                                type="checkbox"
                                className="checkbox checkbox-success"
                                checked={showOnlyActive}
                                onChange={() => setShowOnlyActive(!showOnlyActive)}
                            />
                        </label>
                    </div>
                </div>
            </div>

            {isLoading ? (
                <Loading />
            ) : (
                <div className="flex justify-center"> {/* Center the table */}
                    <div className="overflow-x-auto"> {/* Remove w-full */}
                        <DataTable
                            data={filteredData}
                            columns={columns}
                            searchable={false} // We're handling search manually
                            onRowClick={handleRowClick}
                            emptyMessage="Nenhuma meta encontrada"
                            className="table-auto"
                            // Use the new props for common columns with enhanced permission options
                            includeStatusColumn={true}
                            statusColumnOptions={{
                                handleActiveChange: handleActiveChange,
                                permissionOptions
                            }}
                            includeActionsColumn={true}
                            actionsColumnOptions={{
                                handlers: {
                                    onEdit: handleEditMeta,
                                    onDelete: openDeleteModal
                                },
                                permissionOptions,
                                options: {
                                    showEdit: true,
                                    showDelete: true,
                                    nameField: 'nome'
                                }
                            }}
                        />
                    </div>
                </div>
            )}

            <MetaModal
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                metaId={selectedMetaId}
                onSave={handleSaveMeta}
                lojas={lojas}
            />

            <ConfirmationModal
                isOpen={isDeleteModalOpen}
                onClose={() => setIsDeleteModalOpen(false)}
                onConfirm={handleDeleteMeta}
                title="Excluir Meta"
                message={`Tem certeza que deseja excluir a meta "${metaNameToDelete}"? Esta ação não pode ser desfeita.`}
                confirmText="Excluir"
                confirmButtonClass="btn-error"
            />
        </div>
    );
}
