import React, { useState, useCallback, useMemo } from 'react';
import { FaPlus } from 'react-icons/fa';
import Table from '../../components/Table';
import Loading from '../../components/Loading';
import MetaModal from '../../components/modal/MetaModal';
import DeleteModal from '../../components/modal/DeleteModal';
import MetaFilters from './metaFilters';
import { useMetas } from '../../hooks/useMetas';
import { useLojas } from '../../hooks/useLojas';
import { usePermissions } from '../../hooks/usePermissions';
import { useDebounce } from '../../hooks/useDebounce';
import { getMetaColumns } from './metaColumns';

export default function MetaPage() {
    // Custom hooks for data and state management
    const {
        metas,
        filteredMetas,
        isLoading,
        searchField,
        searchQuery,
        showActive,
        selectedLoja,
        fetchMetas,
        updateMetaStatus,
        deleteMeta,
        setSearchField,
        setSearchQuery,
        setShowActive,
        setSelectedLoja
    } = useMetas();

    const { lojas } = useLojas();
    const { checkPermission } = usePermissions();

    // Local state for modals
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedMetaId, setSelectedMetaId] = useState(null);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [metaToDelete, setMetaToDelete] = useState(null);
    const [metaNameToDelete, setMetaNameToDelete] = useState("");

    // Debounced search handler
    const debouncedSetSearchQuery = useDebounce(setSearchQuery, 300);

    // Event handlers
    const handleSearchQueryChange = (value) => {
        debouncedSetSearchQuery(value);
    };

    const handleActiveChange = useCallback((id, ativo) => {
        updateMetaStatus(id, ativo, checkPermission());
    }, [updateMetaStatus, checkPermission]);

    const openDeleteModal = useCallback((id, nome) => {
        if (!checkPermission()) {
            return;
        }

        setMetaToDelete(id);
        setMetaNameToDelete(nome);
        setIsDeleteModalOpen(true);
    }, [checkPermission]);

    const handleDeleteMeta = useCallback(async () => {
        const success = await deleteMeta(metaToDelete, checkPermission());
        if (success) {
            setIsDeleteModalOpen(false);
        }
    }, [deleteMeta, metaToDelete, checkPermission]);

    const handleRowClick = useCallback((row) => {
        setSelectedMetaId(row.id);
        setIsModalOpen(true);
    }, []);

    const handleNewMeta = useCallback(() => {
        setSelectedMetaId(null);
        setIsModalOpen(true);
    }, []);

    const handleEditMeta = useCallback((id) => {
        setSelectedMetaId(id);
        setIsModalOpen(true);
    }, []);

    const handleCloseModal = useCallback(() => {
        setIsModalOpen(false);
        setSelectedMetaId(null);
    }, []);

    const handleSaveMeta = useCallback(() => {
        fetchMetas();
        setIsModalOpen(false);
    }, [fetchMetas]);

    // Memoized columns definition
    const columns = useMemo(() => getMetaColumns({
        metas,
        handleActiveChange,
        hasEditPermission: checkPermission(),
        hasDeletePermission: checkPermission(),
        onEdit: handleEditMeta,
        onDelete: openDeleteModal
    }), [metas, handleActiveChange, checkPermission, handleEditMeta, openDeleteModal]);

    return (
        <div className="flex flex-col items-center justify-center mt-4 my-4">
            <h2 className="text-2xl font-bold my-4">Metas</h2>

            <button
                onClick={handleNewMeta}
                className="btn btn-primary mb-4 md:mb-0 bg-base-200 border-white hover:bg-white hover:border-base-200 hover:text-base-200"
            >
                <FaPlus className="mr-2" />
                Nova Meta
            </button>

            <MetaFilters
                searchField={searchField}
                onSearchFieldChange={setSearchField}
                searchQuery={searchQuery}
                onSearchQueryChange={handleSearchQueryChange}
                showActive={showActive}
                onShowActiveChange={setShowActive}
                selectedLoja={selectedLoja}
                onSelectedLojaChange={setSelectedLoja}
                lojas={lojas}
            />

            {isLoading ? (
                <Loading />
            ) : (
                <div className="flex justify-center"> {/* Center the table */}
                    <div className="overflow-x-auto"> {/* Remove w-full */}
                        <Table
                            columns={columns}
                            data={filteredMetas}
                            onRowClick={handleRowClick}
                            className="table-auto w-auto" /* Add w-auto to prevent stretching */
                            emptyMessage="Nenhuma meta encontrada"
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

            <DeleteModal
                isOpen={isDeleteModalOpen}
                onClose={() => setIsDeleteModalOpen(false)}
                onConfirm={handleDeleteMeta}
                title="Excluir Meta"
                message={`Tem certeza que deseja excluir a meta "${metaNameToDelete}"? Esta ação não pode ser desfeita.`}
            />
        </div>
    );
}
