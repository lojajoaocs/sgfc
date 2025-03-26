import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { FaPlus } from 'react-icons/fa';
import DataTable from '../../components/common/DataTable';
import Loading from '../../components/Loading';
import UserModal from '../../components/modal/UserProfileModal';
import ConfirmationModal from '../../components/modal/ConfirmationModal';
import { useColaboradores } from '../../hooks/useUsuarios';
import { useLojas } from '../../hooks/useLojas';
import { usePermissions } from '../../hooks/usePermissions';
import { toast } from 'react-toastify';
import { instance } from '../../services/axios';
import avatar from '../../assets/avatar.jpg';
import { useDebounce } from '../../hooks/useDebounce';
import { buildFunctionColumn, buildStoreColumn } from '../../utils/columnBuilder';

export default function UserList() {
    // Use the hook with the original name
    const { colaboradores, isLoading: isLoadingUsers, fetchColaboradores } = useColaboradores();

    // Rename for clarity in this component
    const users = colaboradores;
    const fetchUsers = fetchColaboradores;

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

    // Apply filters when dependencies change
    useEffect(() => {
        if (!users) return;

        let result = [...users];

        // Filter by active status if checkbox is checked
        if (showOnlyActive) {
            result = result.filter(user => user.ativo);
        }

        // Filter by selected loja if any
        if (selectedLoja) {
            result = result.filter(user => {
                // Check if user has colaboradores and if any of them belong to the selected loja
                return user.colaboradores?.some(
                    colaborador => colaborador.loja_id === selectedLoja
                );
            });
        }

        // Filter by search query using the selected search field
        if (searchQuery) {
            result = result.filter(user => {
                if (searchField === 'username') {
                    return user.username && user.username.toLowerCase().includes(searchQuery.toLowerCase());
                } else if (searchField === 'email') {
                    return user.email && user.email.toLowerCase().includes(searchQuery.toLowerCase());
                }
                return false;
            });
        }

        setFilteredData(result);
    }, [users, searchQuery, showOnlyActive, selectedLoja, searchField]);

    // Enhanced checkPermission function that accepts specific capabilities
    const checkSpecificPermission = useCallback((requiredCapabilities = ['COD2']) => {
        if (isAdmin) return true; // Admin always has all permissions

        // Check if user has any of the required capabilities
        return requiredCapabilities.some(cap => capacidadesArray.includes(cap));
    }, [isAdmin, capacidadesArray]);

    // Handle active status change
    const handleActiveChange = useCallback(async (id, ativo) => {
        // Check for permission
        if (!checkSpecificPermission(['COD2'])) {
            toast.warning('Você não tem permissão para alterar o status');
            return;
        }

        try {
            await instance.put('user/update/id', { id, ativo: !ativo });
            toast.success('Status atualizado com sucesso');
            fetchUsers(); // Refresh the list
        } catch (error) {
            console.error('Failed to update status:', error);
            toast.error('Falha ao atualizar status');
        }
    }, [checkSpecificPermission, fetchUsers]);

    // Open delete modal
    const openDeleteModal = useCallback((id, username) => {
        // Check for permission
        if (!checkSpecificPermission(['COD2'])) {
            toast.warning('Você não tem permissão para excluir usuários');
            return;
        }

        setUserToDelete(id);
        setUserNameToDelete(username);
        setIsDeleteModalOpen(true);
    }, [checkSpecificPermission]);

    // Handle delete user
    const handleDeleteUser = useCallback(async () => {
        // Check for permission
        if (!checkSpecificPermission(['COD2'])) {
            toast.warning('Você não tem permissão para excluir usuários');
            return false;
        }

        try {
            await instance.delete(`user/delete/${userToDelete}`);
            toast.success('Usuário excluído com sucesso');
            setIsDeleteModalOpen(false);
            fetchUsers(); // Refresh the list
            return true;
        } catch (error) {
            console.error('Failed to delete user:', error);
            toast.error('Falha ao excluir usuário');
            return false;
        }
    }, [userToDelete, checkSpecificPermission, fetchUsers]);

    // Row click handler
    const handleRowClick = useCallback((row) => {
        // Check for permission
        if (!checkSpecificPermission(['COD2'])) {
            toast.warning('Você não tem permissão para visualizar detalhes de usuários');
            return;
        }

        setSelectedUserId(row.id);
        setIsModalOpen(true);
    }, [checkSpecificPermission]);

    // New user handler
    const handleNewUser = useCallback(() => {
        // Check for permission
        if (!checkSpecificPermission(['COD2'])) {
            toast.warning('Você não tem permissão para criar usuários');
            return;
        }

        setSelectedUserId(null);
        setIsModalOpen(true);
    }, [checkSpecificPermission]);

    // Edit user handler
    const handleEditUser = useCallback((id) => {
        // Check for permission
        if (!checkSpecificPermission(['COD2'])) {
            toast.warning('Você não tem permissão para editar usuários');
            return;
        }

        setSelectedUserId(id);
        setIsModalOpen(true);
    }, [checkSpecificPermission]);

    const handleCloseModal = useCallback(() => {
        setIsModalOpen(false);
        setSelectedUserId(null);
    }, []);

    const handleSaveUser = useCallback(() => {
        fetchUsers(); // Refresh the user list
        setIsModalOpen(false);
    }, [fetchUsers]);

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

    // Define columns - IMPORTANT: Remove status and actions columns since they'll be added by DataTable
    const columns = useMemo(() => {
        if (!users || !users.length) return [];

        return [
            {
                header: '',
                accessor: 'profileImg',
                className: 'w-[50px]',
                render: (row) => (
                    <div className="avatar">
                        <div className="w-8 h-8 rounded-full">
                            <img src={row.profile_img || avatar} alt="Profile" className="object-cover" />
                        </div>
                    </div>
                )
            },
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
            // Use the buildStoreFunctionColumn with debugging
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
                onClose={handleCloseModal}
                userId={selectedUserId}
                onSave={handleSaveUser}
                lojas={lojas}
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
