import React, { useState, useCallback, useMemo } from 'react';
import { FaPlus } from 'react-icons/fa';
import Table from '../../components/Table';
import Loading from '../../components/Loading';
import MetaIndividualModal from '../../components/modal/MetaIndividualModal';
import DeleteModal from '../../components/modal/DeleteModal';
import MetaIndividualFilters from './metaIndividualFilters';
import { useMetasIndividuais } from '../../hooks/useMetasIndividuais';
import { useMetas } from '../../hooks/useMetas';
import { useColaboradores } from '../../hooks/useUsuarios';
import { usePermissions } from '../../hooks/usePermissions';
import { useDebounce } from '../../hooks/useDebounce';
import { getMetaIndividualColumns } from './metaIndividualColumns';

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
        deleteMetaIndividual,
        setSearchField,
        setSearchQuery,
        setSelectedMeta,
        setSelectedColaborador
    } = useMetasIndividuais();

    const { metas } = useMetas();
    const { colaboradores } = useColaboradores();
    const { checkPermission } = usePermissions();

    // Local state for modals
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedMetaIndividualId, setSelectedMetaIndividualId] = useState(null);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [metaIndividualToDelete, setMetaIndividualToDelete] = useState(null);
    const [metaIndividualNameToDelete, setMetaIndividualNameToDelete] = useState("");

    // Debounced search handler
    const debouncedSetSearchQuery = useDebounce(setSearchQuery, 300);

    // Event handlers
    const handleSearchQueryChange = (value) => {
        debouncedSetSearchQuery(value);
    };

    const openDeleteModal = useCallback((id, nome) => {
        if (!checkPermission()) {
            return;
        }

        setMetaIndividualToDelete(id);
        setMetaIndividualNameToDelete(nome);
        setIsDeleteModalOpen(true);
    }, [checkPermission]);

    const handleDeleteMetaIndividual = useCallback(async () => {
        const success = await deleteMetaIndividual(metaIndividualToDelete, checkPermission());
        if (success) {
            setIsDeleteModalOpen(false);
        }
    }, [deleteMetaIndividual, metaIndividualToDelete, checkPermission]);

    const handleRowClick = useCallback((row) => {
        setSelectedMetaIndividualId(row.id);
        setIsModalOpen(true);
    }, []);

    const handleNewMetaIndividual = useCallback(() => {
        setSelectedMetaIndividualId(null);
        setIsModalOpen(true);
    }, []);

    const handleEditMetaIndividual = useCallback((id) => {
        setSelectedMetaIndividualId(id);
        setIsModalOpen(true);
    }, []);

    const handleCloseModal = useCallback(() => {
        setIsModalOpen(false);
        setSelectedMetaIndividualId(null);
    }, []);

    const handleSaveMetaIndividual = useCallback(() => {
        fetchMetasIndividuais();
        setIsModalOpen(false);
    }, [fetchMetasIndividuais]);

    // Memoized columns definition
    const columns = useMemo(() => getMetaIndividualColumns({
        metasIndividuais,
        hasEditPermission: checkPermission(),
        hasDeletePermission: checkPermission(),
        onEdit: handleEditMetaIndividual,
        onDelete: openDeleteModal
    }), [metasIndividuais, checkPermission, handleEditMetaIndividual, openDeleteModal]);

    return (
        <div className="flex flex-col items-center justify-center mt-4 my-4">
            <h2 className="text-2xl font-bold my-4">Metas Individuais</h2>

            <button
                onClick={handleNewMetaIndividual}
                className="btn btn-primary mb-4 md:mb-0 bg-base-200 border-white hover:bg-white hover:border-base-200 hover:text-base-200"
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
                        <Table
                            columns={columns}
                            data={filteredMetasIndividuais}
                            onRowClick={handleRowClick}
                            className="table-auto w-auto"
                            emptyMessage="Nenhuma meta individual encontrada"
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

            <DeleteModal
                isOpen={isDeleteModalOpen}
                onClose={() => setIsDeleteModalOpen(false)}
                onConfirm={handleDeleteMetaIndividual}
                title="Excluir Meta Individual"
                message={`Tem certeza que deseja excluir a meta individual "${metaIndividualNameToDelete}"? Esta ação não pode ser desfeita.`}
            />
        </div>
    );
}
