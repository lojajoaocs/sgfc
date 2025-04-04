import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { FaPlus } from 'react-icons/fa';
import DataTable from '../../components/common/DataTable';
import Loading from '../../components/Loading';
import UserModal from '../../components/modal/UserProfileModal';
import ConfirmationModal from '../../components/modal/ConfirmationModal';
import useUsuarios from '../../hooks/useUsuarios';
import { useLojas } from '../../hooks/useLojas';
import { usePermissions } from '../../hooks/usePermissions';
import { toast } from 'react-toastify';
import { useDebounce } from '../../hooks/useDebounce';
import { buildFunctionColumn, buildProfileImageColumn, buildStoreColumn } from '../../utils/columnBuilder';
import { hasPermission } from '../../utils/permission';

export default function UserList() {
    // Use the useUsuarios hook for all user-related operations
    const {
        colaboradores,
        isLoading: isLoadingUsers,
        deleteColaborador,
        updateUserStatus,
        refetchColaboradores,
        useCurrentUser,
        createColaborador,
        updateColaborador
    } = useUsuarios({
        initialFetch: true,
        useCache: true
    });

    // Get current user for sidebar update check
    const { data: currentUser } = useCurrentUser();

    // Rename for clarity in this component
    const users = colaboradores;

    // Add lojas hook
    const { lojas, isLoading: isLoadingLojas } = useLojas();

    const { isAdmin, capacidadesArray } = usePermissions();

    // Local state for modals
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedUserId, setSelectedUserId] = useState(null);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [userToDelete, setUserToDelete] = useState(null);
    const [userNameToDelete, setUserNameToDelete] = useState("");

    // Filter states
    const [filteredData, setFilteredData] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchField, setSearchField] = useState('username');
    const [showOnlyActive, setShowOnlyActive] = useState(false);
    const [selectedLoja, setSelectedLoja] = useState('');

    // Debounced search
    const debouncedSearch = useDebounce((query) => {
        setSearchQuery(query);
    }, 300);

    // Combined loading state
    const isLoading = isLoadingUsers || isLoadingLojas;

    // Permission check using the utility function
    const checkSpecificPermission = useCallback((requiredCapabilities = ['COD2']) => {
        return hasPermission(isAdmin, capacidadesArray, requiredCapabilities);
    }, [isAdmin, capacidadesArray]);

    // Apply filters when dependencies change
    useEffect(() => {
        if (!users?.length) return;

        // Apply all filters in a single pass for better performance
        const result = users.filter(user => {
            // Filter by active status
            if (showOnlyActive && !user.ativo) return false;

            // Filter by selected loja
            if (selectedLoja && !user.colaboradores?.some(
                colaborador => colaborador.loja_id === selectedLoja
            )) return false;

            // Filter by search query
            if (searchQuery) {
                const field = user[searchField];
                if (!field || !field.toLowerCase().includes(searchQuery.toLowerCase())) {
                    return false;
                }
            }

            return true;
        });

        setFilteredData(result);
    }, [users, searchQuery, showOnlyActive, selectedLoja, searchField]);

    // Handle active status change - define this first so it can be used in other callbacks
    const handleStatusToggle = useCallback(async (id, currentStatus) => {
        try {
            await updateUserStatus({ id, ativo: !currentStatus });
            refetchColaboradores();
        } catch (error) {
            console.error('Error toggling status:', error);
        }
    }, [updateUserStatus, refetchColaboradores]);

    // Handle active status change for DataTable
    const handleActiveChange = useCallback(async (id, ativo) => {
        if (!checkSpecificPermission(['COD2'])) {
            toast.warning('Você não tem permissão para alterar o status');
            return;
        }

        await handleStatusToggle(id, ativo);
    }, [checkSpecificPermission, handleStatusToggle]);

    // Handle user deletion - define this first so it can be used in other callbacks
    const performUserDeletion = useCallback(async (id) => {
        try {
            await deleteColaborador(id);
            refetchColaboradores();
            return true;
        } catch (error) {
            console.error('Error deleting user:', error);
            return false;
        }
    }, [deleteColaborador, refetchColaboradores]);

    // Open delete modal
    const openDeleteModal = useCallback((id, username) => {
        if (!checkSpecificPermission(['COD2'])) {
            toast.warning('Você não tem permissão para excluir usuários');
            return;
        }

        setUserToDelete(id);
        setUserNameToDelete(username);
        setIsDeleteModalOpen(true);
    }, [checkSpecificPermission]);

    // Handle delete user confirmation
    const handleDeleteUser = useCallback(async () => {
        if (!checkSpecificPermission(['COD2'])) {
            toast.warning('Você não tem permissão para excluir usuários');
            return false;
        }

        const success = await performUserDeletion(userToDelete);
        if (success) {
            setIsDeleteModalOpen(false);
        }
        return success;
    }, [userToDelete, checkSpecificPermission, performUserDeletion]);

    // Row click handler
    const handleRowClick = useCallback((row) => {
        if (!checkSpecificPermission(['COD2'])) {
            toast.warning('Você não tem permissão para visualizar detalhes de usuários');
            return;
        }

        setSelectedUserId(row.id);
        setIsModalOpen(true);
    }, [checkSpecificPermission]);

    // New user handler
    const handleNewUser = useCallback(() => {
        if (!checkSpecificPermission(['COD2'])) {
            toast.warning('Você não tem permissão para criar usuários');
            return;
        }

        setSelectedUserId(null);
        setIsModalOpen(true);
    }, [checkSpecificPermission]);

    // Edit user handler
    const handleEditUser = useCallback((id) => {
        if (!checkSpecificPermission(['COD2'])) {
            toast.warning('Você não tem permissão para editar usuários');
            return;
        }

        setSelectedUserId(id);
        setIsModalOpen(true);
    }, [checkSpecificPermission]);

    // Handle save user - updated to use the hook and dispatch event for sidebar update
    const handleSaveUser = useCallback((userData) => {
        // Close modal first
        setIsModalOpen(false);
        setSelectedUserId(null);
        
        // Refresh the user list
        refetchColaboradores();
        
        // If this is the current user, dispatch an event to update the sidebar
        if (currentUser && userData && userData.id === currentUser.id) {
            // Dispatch a custom event with the updated user data
            document.dispatchEvent(new CustomEvent('user-profile-updated', { 
                detail: userData 
            }));
        }
    }, [refetchColaboradores, currentUser]);

    // Handle loja filter change
    const handleLojaFilterChange = useCallback((e) => {
        setSelectedLoja(e.target.value);
    }, []);

    // Handle search change with debounce
    const handleSearchChange = useCallback((e) => {
        debouncedSearch(e.target.value);
    }, [debouncedSearch]);

    // Define permission options for column builders using useMemo
    const permissionOptions = useMemo(() => ({
        isAdmin,
        userCapabilities: capacidadesArray,
        requiredCapabilities: ['COD2'],
        actionCapabilities: {
            edit: ['COD2'],
            delete: ['COD2'],
            status: ['COD2']
        }
    }), [isAdmin, capacidadesArray]);

    // Define columns - memoized for performance
    const columns = useMemo(() => {
        if (!users?.length) return [];

        return [
            buildProfileImageColumn('', { size: 'w-8 h-8' }),
            {
                header: 'Nome',
                accessor: 'username',
                className: 'min-w-[150px]'
            },
            {
                header: 'E-mail',
                accessor: 'email',
                className: 'min-w-[200px]'
            },
            buildStoreColumn('Lojas', {
                maxItems: 2,
                showDefault: true,
                className: 'min-w-[150px]'
            }),
            buildFunctionColumn('Funções', {
                maxItems: 2,
                className: 'min-w-[150px]'
            })
        ];
    }, [users]);

    // Check if user has permission to create new users
    const canCreateUser = checkSpecificPermission(['COD2']);

    return (
        <div className="flex flex-col items-center justify-center mt-4 my-4">
            <h2 className="text-2xl font-bold my-4">Usuários</h2>

            <div className="w-full max-w-6xl px-4 mb-4 flex justify-center">
                <button
                    onClick={handleNewUser}
                    className="btn btn-primary mb-4 md:mb-0 bg-base-200 border-white hover:bg-white hover:border-base-200 hover:text-base-200"
                    disabled={!canCreateUser}
                >
                    <FaPlus className="mr-2" />
                    Novo Usuário
                </button>
            </div>

            {/* Filter Section - All in one line */}
            <div className="w-full max-w-6xl px-4 mb-4">
                <div className="flex flex-wrap gap-4 items-center justify-center bg-base-200 p-4 rounded-lg">
                    {/* Search Field with Field Selector */}
                    <div className="flex gap-2">
                        <div className="form-control">
                            <input
                                type="text"
                                placeholder="Pesquisar..."
                                className="input input-bordered w-[150px]"
                                onChange={handleSearchChange}
                            />
                        </div>
                        <div className="form-control">
                            <select
                                className="select select-bordered w-[100px]"
                                value={searchField}
                                onChange={(e) => setSearchField(e.target.value)}
                            >
                                <option value="username">Nome</option>
                                <option value="email">Email</option>
                            </select>
                        </div>
                    </div>

                    {/* Loja Filter */}
                    <div className="form-control">
                        <select
                            className="select select-bordered w-[150px]"
                            value={selectedLoja}
                            onChange={handleLojaFilterChange}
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
                            <span className="label-text">Mostrar apenas ativos</span>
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
                <div className="flex justify-center">
                    <div className="overflow-x-auto">
                        <DataTable
                            data={filteredData}
                            columns={columns}
                            searchable={false} // We're handling search manually
                            onRowClick={handleRowClick}
                            emptyMessage="Nenhum usuário encontrado"
                            className="table-auto"
                            // Add these props to match MetaPage approach
                            includeStatusColumn={true}
                            statusColumnOptions={{
                                handleActiveChange: handleActiveChange,
                                permissionOptions
                            }}
                            includeActionsColumn={true}
                            actionsColumnOptions={{
                                handlers: {
                                    onEdit: handleEditUser,
                                    onDelete: openDeleteModal
                                },
                                permissionOptions,
                                options: {
                                    showEdit: true,
                                    showDelete: true,
                                    nameField: 'username'
                                }
                            }}
                        />
                    </div>
                </div>
            )}

            <UserModal
                isOpen={isModalOpen}
                onClose={() => {
                    setIsModalOpen(false);
                    setSelectedUserId(null);
                }}
                userId={selectedUserId}
                onSave={handleSaveUser}
                lojas={lojas}
                // Pass the hook functions directly to the modal
                createColaborador={createColaborador}
                updateColaborador={updateColaborador}
            />

            <ConfirmationModal
                isOpen={isDeleteModalOpen}
                onClose={() => setIsDeleteModalOpen(false)}
                onConfirm={handleDeleteUser}
                title="Excluir Usuário"
                message={`Tem certeza que deseja excluir o usuário "${userNameToDelete}"? Esta ação não pode ser desfeita.`}
                confirmText="Excluir"
                confirmButtonClass="btn-error"
            />
        </div>
    );
}

