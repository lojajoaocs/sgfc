import React, { useState, useCallback, useMemo } from 'react';
import { FaPlus } from 'react-icons/fa';
import DataTable from '../../components/common/DataTable';
import Loading from '../../components/Loading';
import MetaIndividualModal from '../../components/modal/MetaIndividualModal';
import ConfirmationModal from '../../components/modal/ConfirmationModal';
import MetaIndividualFilters from './metaIndividualFilters';
import { useMetasIndividuais } from '../../hooks/useMetasIndividuais';
import { useMetas } from '../../hooks/useMetas';
import useUsuarios from '../../hooks/useUsuarios'; // Changed from useColaboradores
import { usePermissions } from '../../hooks/usePermissions';
import { useDebounce } from '../../hooks/useDebounce';
import { buildCurrencyColumn, buildDateColumn, buildProgressColumn } from '../../utils/columnBuilder.jsx';
import { instance } from '../../services/axios';
import { toast } from 'react-toastify';

export default function MetaIndividualPage() {
    // Custom hooks for data and state management
    const {
        metasIndividuais,
        filteredMetasIndividuais,
        isLoading,
        searchField,
        searchQuery,
        selectedMeta,
        selectedColaborador,
        fetchMetasIndividuais,
        setSearchField,
        setSearchQuery,
        setSelectedMeta,
        setSelectedColaborador,
        setMetasIndividuais
    } = useMetasIndividuais();

    const { metas } = useMetas();
    
    // Changed from useColaboradores to useUsuarios
    const { colaboradores } = useUsuarios({
        initialFetch: true,
        useCache: true
    });
    
    const { isAdmin, capacidadesArray } = usePermissions();

    // Local state for modals
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedMetaIndividualId, setSelectedMetaIndividualId] = useState(null);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [metaIndividualToDelete, setMetaIndividualToDelete] = useState(null);
    const [metaIndividualNameToDelete, setMetaIndividualNameToDelete] = useState("");

    // Debounced search handler
    const debouncedSetSearchQuery = useDebounce(setSearchQuery, 300);

    // Enhanced permission check function
    const checkSpecificPermission = useCallback((requiredCapabilities = ['COD2']) => {
        if (isAdmin) return true; // Admin always has all permissions
        
        // Check if user has any of the required capabilities
        return requiredCapabilities.some(cap => capacidadesArray.includes(cap));
    }, [isAdmin, capacidadesArray]);

    // Event handlers
    const handleSearchQueryChange = (value) => {
        debouncedSetSearchQuery(value);
    };

    // Handle status change with specific permission check
    const handleActiveChange = useCallback(async (id, ativo) => {
        // Check for UPDATE_STATUS permission specifically
        if (!checkSpecificPermission(['UPDATE_META_INDIVIDUAL_STATUS', 'COD2', 'ADMIN'])) {
            toast.warning('Você não tem permissão para alterar o status');
            return;
        }

        try {
            await instance.put('meta-individual/update/id', {
                id,
                ativo: !ativo
            });

            // Update local state directly instead of refetching
            setMetasIndividuais(prevMetas =>
                prevMetas.map(meta =>
                    meta.id === id ? { ...meta, ativo: !ativo } : meta
                )
            );

            toast.success('Status atualizado com sucesso');
        } catch (error) {
            console.error('Failed to update status:', error);
            toast.error('Falha ao atualizar status');
        }
    }, [checkSpecificPermission, setMetasIndividuais]);

    const openDeleteModal = useCallback((id, nome) => {
        // Check for DELETE_META_INDIVIDUAL permission specifically
        if (!checkSpecificPermission(['DELETE_META_INDIVIDUAL', 'COD2', 'ADMIN'])) {
            toast.warning('Você não tem permissão para excluir metas individuais');
            return;
        }

        setMetaIndividualToDelete(id);
        setMetaIndividualNameToDelete(nome);
        setIsDeleteModalOpen(true);
    }, [checkSpecificPermission]);

    const handleDeleteMetaIndividual = useCallback(async () => {
        // Check for DELETE_META_INDIVIDUAL permission specifically
        if (!checkSpecificPermission(['DELETE_META_INDIVIDUAL', 'COD2', 'ADMIN'])) {
            toast.warning('Você não tem permissão para excluir metas individuais');
            return false;
        }

        try {
            await instance.delete('meta-individual/delete/id', { data: { id: metaIndividualToDelete } });

            // Update local state directly
            setMetasIndividuais(prevMetas =>
                prevMetas.filter(meta => meta.id !== metaIndividualToDelete)
            );

            toast.success('Meta individual excluída com sucesso');
            setIsDeleteModalOpen(false);
            return true;
        } catch (error) {
            console.error('Failed to delete meta individual:', error);
            toast.error('Falha ao excluir meta individual');
            return false;
        }
    }, [metaIndividualToDelete, checkSpecificPermission, setMetasIndividuais]);

    const handleRowClick = useCallback((row) => {
        // Check for VIEW_META_INDIVIDUAL_DETAILS permission specifically
        if (!checkSpecificPermission(['VIEW_META_INDIVIDUAL_DETAILS', 'EDIT_META_INDIVIDUAL', 'COD2', 'ADMIN'])) {
            toast.warning('Você não tem permissão para visualizar detalhes de metas individuais');
            return;
        }
        
        setSelectedMetaIndividualId(row.id);
        setIsModalOpen(true);
    }, [checkSpecificPermission]);

    const handleNewMetaIndividual = useCallback(() => {
        // Check for CREATE_META_INDIVIDUAL permission specifically
        if (!checkSpecificPermission(['CREATE_META_INDIVIDUAL', 'COD2', 'ADMIN'])) {
            toast.warning('Você não tem permissão para criar metas individuais');
            return;
        }
        
        setSelectedMetaIndividualId(null);
        setIsModalOpen(true);
    }, [checkSpecificPermission]);

    const handleEditMetaIndividual = useCallback((id) => {
        // Check for EDIT_META_INDIVIDUAL permission specifically
        if (!checkSpecificPermission(['EDIT_META_INDIVIDUAL', 'COD2', 'ADMIN'])) {
            toast.warning('Você não tem permissão para editar metas individuais');
            return;
        }
        
        setSelectedMetaIndividualId(id);
        setIsModalOpen(true);
    }, [checkSpecificPermission]);

    const handleCloseModal = useCallback(() => {
        setIsModalOpen(false);
        setSelectedMetaIndividualId(null);
    }, []);

    const handleSaveMetaIndividual = useCallback(() => {
        fetchMetasIndividuais();
        setIsModalOpen(false);
    }, [fetchMetasIndividuais]);

    // Define columns directly in the component using column builders
    const columns = useMemo(() => {
        if (!metasIndividuais || !metasIndividuais.length) return [];

        // Define base columns explicitly
        const baseColumns = [
            {
                header: 'Meta',
                accessor: 'meta_nome',
                className: 'min-w-[40px]',
                render: (row) => row.meta?.nome || '-'
            },
            {
                header: 'Colaborador',
                accessor: 'colaborador_nome',
                className: 'min-w-[40px]',
                render: (row) => row.colaborador?.username || row.colaborador?.email || '-'
            }
        ];

        // Add specialized columns using column builders
        const specializedColumns = [
            buildCurrencyColumn('valor_meta', 'Valor Meta',{ className: 'w-24' }),
            buildCurrencyColumn('valor_realizado', 'Valor Realizado',{ className: 'w-24' }),
            buildProgressColumn('valor_realizado', 'valor_meta', 'Progresso',{ className: 'w-24' }),
            buildDateColumn('data_inicial', 'Data Inicial',{ className: 'w-24' }),
            buildDateColumn('data_final', 'Data Final',{ className: 'w-24' })
        ];

        return [...baseColumns, ...specializedColumns];
    }, [metasIndividuais]);

    // Define enhanced permission options with action-specific capabilities
    const permissionOptions = {
        isAdmin,
        userCapabilities: capacidadesArray,
        requiredCapabilities: ['COD2', 'ADMIN'],
        // Add specific capabilities for each action type
        actionCapabilities: {
            edit: ['EDIT_META_INDIVIDUAL', 'COD2', 'ADMIN'],
            delete: ['DELETE_META_INDIVIDUAL', 'COD2', 'ADMIN'],
            status: ['UPDATE_META_INDIVIDUAL_STATUS', 'COD2', 'ADMIN']
        }
    };

    // Check if user has permission to create new meta individuals
    const canCreateMetaIndividual = checkSpecificPermission(['CREATE_META_INDIVIDUAL', 'COD2', 'ADMIN']);

    return (
        <div className="flex flex-col items-center justify-center mt-4 my-4">
            <h2 className="text-2xl font-bold my-4">Metas Individuais</h2>

            <button
                onClick={handleNewMetaIndividual}
                className="btn btn-primary mb-4 md:mb-0 bg-base-200 border-white hover:bg-white hover:border-base-200 hover:text-base-200"
                disabled={!canCreateMetaIndividual}
            >
                <FaPlus className="mr-2" />
                Nova Meta Individual
            </button>

            <MetaIndividualFilters
                searchField={searchField}
                onSearchFieldChange={setSearchField}
                searchQuery={searchQuery}
                onSearchQueryChange={handleSearchQueryChange}
                selectedMeta={selectedMeta}
                onSelectedMetaChange={setSelectedMeta}
                selectedColaborador={selectedColaborador}
                onSelectedColaboradorChange={setSelectedColaborador}
                metas={metas}
                colaboradores={colaboradores}
            />

            {isLoading ? (
                <Loading />
            ) : (
                <div className="flex justify-center">
                    <div className="overflow-x-auto">
                        <DataTable
                            data={filteredMetasIndividuais}
                            columns={columns}
                            searchable={false} // We're handling search manually
                            onRowClick={handleRowClick}
                            emptyMessage="Nenhuma meta individual encontrada"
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
                                    onEdit: handleEditMetaIndividual,
                                    onDelete: openDeleteModal
                                },
                                permissionOptions,
                                options: {
                                    showEdit: true,
                                    showDelete: true,
                                    nameField: 'meta_nome'
                                }
                            }}
                        />
                    </div>
                </div>
            )}

            <MetaIndividualModal
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                metaIndividualId={selectedMetaIndividualId}
                onSave={handleSaveMetaIndividual}
                colaboradores={colaboradores}
            />

            <ConfirmationModal
                isOpen={isDeleteModalOpen}
                onClose={() => setIsDeleteModalOpen(false)}
                onConfirm={handleDeleteMetaIndividual}
                title="Excluir Meta Individual"
                message={`Tem certeza que deseja excluir a meta individual "${metaIndividualNameToDelete}"? Esta ação não pode ser desfeita.`}
                confirmText="Excluir"
                confirmButtonClass="btn-error"
            />
        </div>
    );
}

