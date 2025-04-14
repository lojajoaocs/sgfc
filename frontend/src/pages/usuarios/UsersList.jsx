import React, { useState, useCallback, useEffect } from 'react';
import { FaPlus, FaEdit, FaTrash, FaChevronDown, FaChevronRight, FaStore, FaUserTag, FaToggleOn, FaToggleOff, FaEye } from 'react-icons/fa';
import Loading from '../../components/Loading';
import UserModal from '../../components/modal/UserProfileModal';
import useUsuarios from '../../hooks/useUsuarios';
import { useLojas } from '../../hooks/useLojas';
import { usePermissions } from '../../hooks/usePermissions';
import { toast } from 'react-toastify';
import { useDebounce } from '../../hooks/useDebounce';
import { hasPermission } from '../../utils/permission';
import ComprovanteModal from '../../components/modal/ComprovanteModal';
import ProfileImage from '../../components/common/ProfileImage';

export default function UserList() {
    // Use the useUsuarios hook for all user-related operations
    const {
        colaboradores,
        isLoading: isLoadingUsers,
        deleteColaborador,
        updateUserStatus,
        refetchColaboradores,
        useCurrentUser,
        useProfileImageUrl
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
    const [isImageModalOpen, setIsImageModalOpen] = useState(false);
    const [currentProfileImageId, setCurrentProfileImageId] = useState(null);

    // Use the profile image hook to get the URL for the modal
    const { data: profileImageUrl } = useProfileImageUrl(currentProfileImageId);

    // Filter states
    const [filteredData, setFilteredData] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchField, setSearchField] = useState('username');
    const [showOnlyActive, setShowOnlyActive] = useState(false);
    const [selectedLoja, setSelectedLoja] = useState('');

    // State for expandable rows
    const [expandedRows, setExpandedRows] = useState({});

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

    // Handle active status change
    const handleStatusToggle = useCallback(async (id, currentStatus) => {
        try {
            await updateUserStatus({ id, ativo: !currentStatus });
            refetchColaboradores();
            toast.success(`Usuário ${!currentStatus ? 'ativado' : 'desativado'} com sucesso!`);
        } catch (error) {
            console.error('Error toggling status:', error);
            toast.error('Erro ao alterar status do usuário');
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

    // Handle user deletion with toast confirmation
    const handleDeleteUser = useCallback(async (id, username) => {
        if (!checkSpecificPermission(['COD2'])) {
            toast.warning('Você não tem permissão para excluir usuários');
            return;
        }

        // Use toast for confirmation instead of window.alert
        toast.info(
            <div>
                <p className="mb-2">Tem certeza que deseja excluir o usuário "{username}"? Esta ação não pode ser desfeita.</p>
                <div className="flex justify-end gap-2 mt-2">
                    <button
                        className="btn btn-xs btn-ghost"
                        onClick={() => toast.dismiss()}
                    >
                        Cancelar
                    </button>
                    <button
                        className="btn btn-xs btn-error"
                        onClick={async () => {
                            toast.dismiss();
                            try {
                                await deleteColaborador(id);
                                refetchColaboradores();
                                toast.success('Usuário excluído com sucesso!');
                            } catch (error) {
                                console.error('Error deleting user:', error);
                                toast.error('Erro ao excluir usuário');
                            }
                        }}
                    >
                        Excluir
                    </button>
                </div>
            </div>,
            {
                position: "top-center",
                autoClose: false,
                closeOnClick: false,
                draggable: false,
                closeButton: false,
                toastId: `delete-user-${id}`
            }
        );
    }, [checkSpecificPermission, deleteColaborador, refetchColaboradores]);

    // Row click handler
    const handleRowClick = useCallback((row) => {
        // Toggle expanded state
        setExpandedRows(prev => ({
            ...prev,
            [row.id]: !prev[row.id]
        }));
    }, []);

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
    const handleEditUser = useCallback((e, id) => {
        if (e) e.stopPropagation(); // Prevent row click if event is provided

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

    // Handle view image
    const handleViewImage = useCallback((e, publicId) => {
        e.stopPropagation();
        if (!publicId) return;

        setCurrentProfileImageId(publicId);
        setIsImageModalOpen(true);
    }, []);

    // Check if user has permission to create new users
    const canCreateUser = checkSpecificPermission(['COD2']);

    return (
        <div className="flex flex-col items-center justify-center mt-4 my-4">
            <h2 className="text-2xl font-bold my-4">Usuários</h2>

            <div className="w-full max-w-6xl px-4 mb-4 flex justify-center">
                <button
                    onClick={handleNewUser}
                    className="btn btn-primary mb-4 md:mb-0"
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
                <div className="w-full max-w-6xl px-4">
                    <div className="overflow-x-auto">
                        <table className="table table-zebra w-full">
                            <thead>
                                <tr>
                                    <th className="w-10"></th>
                                    <th className="w-10">Foto</th>
                                    <th>Nome</th>
                                    <th>E-mail</th>
                                    <th className="w-20 text-center">Status</th>
                                    <th className="w-20 text-center">Ações</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredData.length > 0 ? (
                                    filteredData.map(user => (
                                        <React.Fragment key={user.id}>
                                            <tr
                                                className="hover cursor-pointer"
                                                onClick={() => handleRowClick(user)}
                                                onDoubleClick={(e) => {
                                                    e.stopPropagation();
                                                    handleEditUser(e, user.id);
                                                }}
                                                title={checkSpecificPermission(['COD2']) ? "Duplo clique para editar" : ""}
                                            >
                                                <td>
                                                    {expandedRows[user.id] ? (
                                                        <FaChevronDown className="text-primary" />
                                                    ) : (
                                                        <FaChevronRight />
                                                    )}
                                                </td>
                                                <td onClick={(e) => e.stopPropagation()}>
                                                    <div className="relative group">
                                                        <ProfileImage
                                                            publicId={user.profile_img}
                                                            size="w-8 h-8"
                                                            className="ring ring-primary ring-offset-base-100 ring-offset-1"
                                                        />
                                                        {user.profile_img && (
                                                            <div
                                                                className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-full cursor-pointer"
                                                                onClick={(e) => handleViewImage(e, user.profile_img)}
                                                            >
                                                                <FaEye className="text-white w-4 h-4" />
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                                <td>{user.username}</td>
                                                <td>{user.email}</td>
                                                <td className="text-center">
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleActiveChange(user.id, user.ativo);
                                                        }}
                                                        title={user.ativo ? 'Ativo' : 'Inativo'}
                                                        className="btn btn-ghost btn-xs p-0"
                                                    >
                                                        {user.ativo ? (
                                                            <FaToggleOn className="text-success text-xl" />
                                                        ) : (
                                                            <FaToggleOff className="text-error text-xl" />
                                                        )}
                                                    </button>
                                                </td>
                                                <td>
                                                    <div className="flex justify-center gap-1">
                                                        <button
                                                            className="btn btn-ghost btn-xs text-primary"
                                                            onClick={(e) => handleEditUser(e, user.id)}
                                                            title="Editar"
                                                        >
                                                            <FaEdit />
                                                        </button>
                                                        <button
                                                            className="btn btn-ghost btn-xs text-error"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleDeleteUser(user.id, user.username);
                                                            }}
                                                            title="Excluir"
                                                        >
                                                            <FaTrash />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                            {/* Expanded Row - Only show if expanded */}
                                            {expandedRows[user.id] && (
                                                <tr className="bg-base-200/50">
                                                    <td colSpan={6} className="p-3">
                                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                                            {/* Lojas e Funções - Only show if has data */}
                                                            {user.colaboradores && user.colaboradores.length > 0 && (
                                                                <div className="card bg-base-100 shadow-sm">
                                                                    <div className="card-body p-3">
                                                                        <h3 className="text-xs font-bold flex items-center gap-1 mb-1">
                                                                            <FaStore className="text-primary" size={12} />
                                                                            Lojas e Funções
                                                                        </h3>
                                                                        <div className="divider my-0.5"></div>
                                                                        <div className="space-y-1.5">
                                                                            {user.colaboradores.map((colaborador, index) => {
                                                                                const loja = lojas.find(l => l.id === colaborador.loja_id);
                                                                                return (
                                                                                    <div key={index} className="flex items-center text-xs">
                                                                                        <span className="font-medium">{loja?.nome || 'Loja não encontrada'}</span>
                                                                                        <span className="mx-1 text-gray-400">•</span>
                                                                                        <span className="badge badge-sm badge-outline">{colaborador.funcao?.nome || 'N/A'}</span>
                                                                                        {user.loja_padrao_id === colaborador.loja_id && (
                                                                                            <span className="badge badge-primary badge-sm ml-1">Padrão</span>
                                                                                        )}
                                                                                    </div>
                                                                                );
                                                                            })}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {/* Vendas Corporativas - Only show if has data */}
                                                            {user.vendasCorporativasColaboradores && user.vendasCorporativasColaboradores.length > 0 && (
                                                                <div className="card bg-base-100 shadow-sm">
                                                                    <div className="card-body p-3">
                                                                        <h3 className="text-xs font-bold flex items-center gap-1 mb-1">
                                                                            <FaUserTag className="text-secondary" size={12} />
                                                                            Vendas Corporativas
                                                                        </h3>
                                                                        <div className="divider my-0.5"></div>
                                                                        <div className="space-y-1.5">
                                                                            {user.vendasCorporativasColaboradores.map((vcf, index) => (
                                                                                <div key={index} className="flex items-center text-xs">
                                                                                    <span className="font-medium">{vcf.vendaCorporativa?.nome || 'Venda não encontrada'}</span>
                                                                                    <span className="mx-1 text-gray-400">•</span>
                                                                                    <span className="badge badge-sm badge-outline badge-secondary">{vcf.funcao?.nome || 'N/A'}</span>
                                                                                </div>
                                                                            ))}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {/* Pontos Extras - Only show if has data */}
                                                            {user.pontosExtrasColaboradores && user.pontosExtrasColaboradores.length > 0 && (
                                                                <div className="card bg-base-100 shadow-sm">
                                                                    <div className="card-body p-3">
                                                                        <h3 className="text-xs font-bold flex items-center gap-1 mb-1">
                                                                            <FaUserTag className="text-accent" size={12} />
                                                                            Pontos Extras
                                                                        </h3>
                                                                        <div className="divider my-0.5"></div>
                                                                        <div className="space-y-1.5">
                                                                            {user.pontosExtrasColaboradores.map((pef, index) => (
                                                                                <div key={index} className="flex items-center text-xs">
                                                                                    <span className="font-medium">{pef.pontoExtra?.nome || 'Ponto extra não encontrado'}</span>
                                                                                    <span className="mx-1 text-gray-400">•</span>
                                                                                    <span className="badge badge-sm badge-outline badge-accent">{pef.funcao?.nome || 'N/A'}</span>
                                                                                </div>
                                                                            ))}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {/* Show a message if no data in any category */}
                                                            {(!user.colaboradores || user.colaboradores.length === 0) &&
                                                                (!user.vendasCorporativasColaboradores || user.vendasCorporativasColaboradores.length === 0) &&
                                                                (!user.pontosExtrasColaboradores || user.pontosExtrasColaboradores.length === 0) && (
                                                                    <div className="col-span-3 text-center py-3 text-gray-500 text-xs">
                                                                        Este usuário não possui atribuições de lojas, vendas corporativas ou pontos extras.
                                                                    </div>
                                                                )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                        </React.Fragment>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="6" className="text-center py-4">
                                            Nenhum usuário encontrado
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* User Modal */}
            {isModalOpen && (
                <UserModal
                    userId={selectedUserId}
                    isOpen={isModalOpen}
                    onClose={() => {
                        setIsModalOpen(false);
                        setSelectedUserId(null);
                    }}
                    onSave={handleSaveUser}
                />
            )}

            {/* Image Preview Modal */}
            {isImageModalOpen && (
                <ComprovanteModal
                    isOpen={isImageModalOpen}
                    onClose={() => setIsImageModalOpen(false)}
                    imageUrl={profileImageUrl}
                    isLoading={!profileImageUrl}
                    title="Imagem de Perfil"
                />
            )}
        </div>
    );


}
