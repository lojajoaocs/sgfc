import React, { useState, useCallback, useMemo } from 'react';
import { FaPlus, FaUserAlt, FaStore, FaUserTag, FaEye, FaUsers, FaDownload, FaTrophy } from 'react-icons/fa';
import Loading from '../../components/Loading';
import UserModal from '../../components/modal/UserProfileModal';
import useUsuarios from '../../hooks/useUsuarios';
import { useLojas } from '../../hooks/useLojas';
import { useMetasIndividuais } from '../../hooks/useMetasIndividuais';
import { usePermissions } from '../../hooks/usePermissions';
import { toast } from 'react-toastify';
import ComprovanteModal from '../../components/modal/ComprovanteModal';
import ProfileImage from '../../components/common/ProfileImage';
import EnhancedDataTable from '../../components/common/EnhancedDataTable';
import { confirmToastObject } from '../../utils/toastObject';
import AdvancedExportButtons from '../../components/export/AdvancedExportButtons';

export default function UserList() {
    // Use the useUsuarios hook for all user-related operations
    const {
        colaboradores,
        isLoading: isLoadingUsers,
        deleteColaborador,
        updateUserStatus,
        refetchColaboradores,
        useCurrentUser,
        useProfileImageUrl,
        isUpdating,
        isDeleting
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

    // Add metas individuais hook
    const { metasIndividuais } = useMetasIndividuais();

    // Get permissions
    const { checkPermission } = usePermissions();

    // Local state for modals
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedUserId, setSelectedUserId] = useState(null);
    const [isImageModalOpen, setIsImageModalOpen] = useState(false);
    const [currentProfileImageId, setCurrentProfileImageId] = useState(null);
    const [expandedRowId, setExpandedRowId] = useState(null);

    // Use the profile image hook to get the URL for the modal
    const { data: profileImageUrl } = useProfileImageUrl(currentProfileImageId);

    // Filter states
    const [searchQuery, setSearchQuery] = useState('');
    const [showOnlyActive, setShowOnlyActive] = useState(true);
    const [selectedLoja, setSelectedLoja] = useState('');
    // Export filter states
    const [exportGroupByStore, setExportGroupByStore] = useState(false);
    const [exportSelectedLoja, setExportSelectedLoja] = useState('');


    // Combined loading state
    const isLoading = isLoadingUsers || isLoadingLojas;

    // Permission checks
    const hasFullAccess = useMemo(() =>
        checkPermission(['ALL-USERS', 'ADMIN']),
        [checkPermission]
    );

    const canCreate = useMemo(() =>
        hasFullAccess || checkPermission(['CREATE_USER', 'COD2']),
        [hasFullAccess, checkPermission]
    );

    const canEditSelf = useMemo(() =>
        checkPermission(['EDIT_USER', 'COD2', 'ADMIN', 'ALL-USERS']),
        [checkPermission]
    );

    const canEditOthers = useMemo(() =>
        checkPermission(['ADMIN', 'ALL-USERS', 'EDIT-OTHER-USERS']),
        [checkPermission]
    );

    const canDelete = useMemo(() =>
        hasFullAccess || checkPermission(['DELETE_USER', 'COD2']),
        [hasFullAccess, checkPermission]
    );

    const canToggleOwnStatus = useMemo(() =>
        checkPermission(['UPDATE_USER_STATUS', 'COD2', 'ADMIN', 'ALL-USERS']),
        [checkPermission]
    );

    const canToggleOthersStatus = useMemo(() =>
        checkPermission(['ADMIN', 'ALL-USERS', 'ALL-USERS-STATUS']),
        [checkPermission]
    );

    // Filter users based on search, active status, and selected loja
    const filteredUsers = useMemo(() => {
        if (!users) return [];

        return users.filter(user => {
            // Filter by active status
            if (showOnlyActive && !user.ativo) return false;

            // Filter by selected loja
            if (selectedLoja && !user.colaboradores?.some(
                colaborador => colaborador.loja_id === selectedLoja
            )) return false;

            // Filter by search query
            if (searchQuery) {
                const searchLower = searchQuery.toLowerCase();
                return (
                    (user.username && user.username.toLowerCase().includes(searchLower)) ||
                    (user.email && user.email.toLowerCase().includes(searchLower)) ||
                    (user.fullName && user.fullName.toLowerCase().includes(searchLower))
                );
            }

            return true;
        });
    }, [users, searchQuery, showOnlyActive, selectedLoja]);

    // Handle confirmed deletion
    const confirmDelete = useCallback(async (id) => {
        try {
            await deleteColaborador(id);
            toast.success('Usuário excluído com sucesso');
            refetchColaboradores();
        } catch (error) {
            console.error('Failed to delete user:', error);
            toast.error('Falha ao excluir usuário');
        }
    }, [deleteColaborador, refetchColaboradores]);

    // Handle active status change
    const handleActiveChange = useCallback(async (user) => {
        const isOwnProfile = user.id === currentUser?.id;

        if (isOwnProfile && !canToggleOwnStatus) {
            toast.warning('Você não tem permissão para alterar seu próprio status');
            return;
        }

        if (!isOwnProfile && !canToggleOthersStatus) {
            toast.warning('Você não tem permissão para alterar o status de outros usuários');
            return;
        }

        try {
            await updateUserStatus({
                id: user.id,
                ativo: !user.ativo
            });
            toast.success('Status atualizado com sucesso');
            refetchColaboradores();
        } catch (error) {
            console.error('Failed to update status:', error);
            toast.error('Falha ao atualizar status');
        }
    }, [canToggleOwnStatus, canToggleOthersStatus, updateUserStatus, refetchColaboradores, currentUser]);

    // Handle edit user
    const handleEditClick = useCallback((user) => {
        const isOwnProfile = user.id === currentUser?.id;

        if (isOwnProfile && !canEditSelf) {
            toast.warning('Você não tem permissão para editar seu perfil');
            return;
        }

        if (!isOwnProfile && !canEditOthers) {
            toast.warning('Você não tem permissão para editar outros usuários');
            return;
        }

        setSelectedUserId(user.id);
        setIsModalOpen(true);
    }, [canEditSelf, canEditOthers, currentUser]);

    // Handle new user
    const handleNewUser = useCallback(() => {
        if (!canCreate) {
            toast.warning('Você não tem permissão para criar usuários');
            return;
        }

        setSelectedUserId(null);
        setIsModalOpen(true);
    }, [canCreate]);

    // Handle delete click to open confirmation toast
    const handleDeleteClick = useCallback((user) => {
        if (!canDelete) {
            toast.warning('Você não tem permissão para excluir usuários');
            return;
        }

        // Get current user ID
        const currentUserId = currentUser?.id;

        // Check if user is trying to delete themselves
        if (user.id === currentUserId) {
            toast.warning('Você não pode excluir sua própria conta');
            return;
        }

        // Check if user is an admin trying to delete another admin
        const isTargetAdmin = user.capacidades?.some(cap => cap.codigo === 'ADMIN');
        const isCurrentUserAdmin = checkPermission(['ADMIN']);

        if (isTargetAdmin && !isCurrentUserAdmin) {
            toast.warning('Apenas administradores podem excluir contas de administradores');
            return;
        }

        // Use toast confirmation instead of modal
        toast.warn(
            <div>
                <p>Tem certeza que deseja excluir o usuário "{user.username}"?</p>
                <p className="text-xs mt-2">Esta ação não pode ser desfeita.</p>
                <div className="flex justify-end gap-2 mt-3">
                    <button
                        className="btn btn-sm btn-outline"
                        onClick={() => toast.dismiss()}
                    >
                        Cancelar
                    </button>
                    <button
                        className="btn btn-sm btn-error"
                        onClick={() => {
                            toast.dismiss(); // Dismiss the confirmation toast first
                            confirmDelete(user.id);
                        }}
                    >
                        Excluir
                    </button>
                </div>
            </div>,
            confirmToastObject
        );
    }, [canDelete, confirmDelete, currentUser, checkPermission]);


    // Handle row click to expand/collapse details
    const handleRowClick = useCallback((user) => {
        setExpandedRowId(expandedRowId === user.id ? null : user.id);
    }, [expandedRowId]);

    // Handle view image
    const handleViewImage = useCallback((publicId) => {
        if (!publicId) return;

        setCurrentProfileImageId(publicId);
        setIsImageModalOpen(true);
    }, []);

    // Handle save user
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

    // Define columns for the data table
    const columns = useMemo(() => [
        {
            header: 'Foto',
            accessor: 'profile_img',
            className: 'w-16',
            render: (user) => (
                <div className="relative group flex justify-center">
                    <ProfileImage
                        publicId={user.profile_img}
                        size="w-8 h-8"
                        className="ring ring-primary ring-offset-base-100 ring-offset-1"
                    />
                    {user.profile_img && (
                        <div
                            className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-full cursor-pointer"
                            onClick={(e) => {
                                e.stopPropagation();
                                handleViewImage(user.profile_img);
                            }}
                        >
                            <FaEye className="text-white w-3 h-3" />
                        </div>
                    )}
                </div>
            )
        },
        {
            header: 'Nome',
            accessor: 'username',
            className: 'min-w-[150px]',
            render: (user) => (
                <div className="font-medium text-primary">
                    {user.username}
                    {!user.ativo && (
                        <span className="ml-2 badge badge-sm badge-ghost">Inativo</span>
                    )}
                </div>
            )
        },
        {
            header: 'E-mail',
            accessor: 'email',
            className: 'min-w-[200px]',
            render: (user) => user.email
        },
        {
            header: 'Lojas',
            accessor: 'lojasCount',
            className: 'w-20 text-center',
            render: (user) => {
                const count = user.colaboradores?.length || 0;
                return (
                    <div className="flex justify-center">
                        <span className="badge badge-primary badge-md">{count}</span>
                    </div>
                );
            }
        }
    ], [handleViewImage]);

    // Define expandable row configuration
    const expandableConfig = useMemo(() => ({
        isRowExpanded: (row) => row.id === expandedRowId,
        onRowClick: handleRowClick,
        renderExpandedContent: (user) => {
            return (
                <div className="p-3 bg-base-200/30 rounded-md space-y-2">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {/* Lojas e Funções - Only show if has data */}
                        {user.colaboradores && user.colaboradores.length > 0 && (
                            <div className="card bg-base-100 shadow-sm">
                                <div className="card-body p-2">
                                    <h3 className="text-2xs font-bold flex items-center gap-1 mb-0.5">
                                        <FaStore className="text-primary" size={10} />
                                        Lojas e Funções
                                    </h3>
                                    <div className="divider my-0.5"></div>
                                    <div className="space-y-1">
                                        {user.colaboradores.map((colaborador, index) => {
                                            const loja = lojas.find(l => l.id === colaborador.loja_id);
                                            return (
                                                <div key={index} className="flex items-center text-2xs">
                                                    <span className="font-medium">{loja?.nome || 'Loja não encontrada'}</span>
                                                    <span className="mx-1 text-gray-400">•</span>
                                                    <span className="badge badge-xs badge-outline">{colaborador.funcao?.nome || 'N/A'}</span>
                                                    {user.loja_padrao_id === colaborador.loja_id && (
                                                        <span className="badge badge-primary badge-xs ml-1">Padrão</span>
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
                                <div className="card-body p-2">
                                    <h3 className="text-2xs font-bold flex items-center gap-1 mb-0.5">
                                        <FaUserTag className="text-secondary" size={10} />
                                        Vendas Corporativas
                                    </h3>
                                    <div className="divider my-0.5"></div>
                                    <div className="space-y-1">
                                        {user.vendasCorporativasColaboradores.map((vcf, index) => (
                                            <div key={index} className="flex items-center text-2xs">
                                                <span className="font-medium">{vcf.vendaCorporativa?.nome || 'Venda não encontrada'}</span>
                                                <span className="mx-1 text-gray-400">•</span>
                                                <span className="badge badge-xs badge-outline badge-secondary">{vcf.funcao?.nome || 'N/A'}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Pontos Extras - Only show if has data */}
                        {user.pontosExtrasColaboradores && user.pontosExtrasColaboradores.length > 0 && (
                            <div className="card bg-base-100 shadow-sm">
                                <div className="card-body p-2">
                                    <h3 className="text-2xs font-bold flex items-center gap-1 mb-0.5">
                                        <FaUserTag className="text-accent" size={10} />
                                        Pontos Extras
                                    </h3>
                                    <div className="divider my-0.5"></div>
                                    <div className="space-y-1">
                                        {user.pontosExtrasColaboradores.map((pef, index) => (
                                            <div key={index} className="flex items-center text-2xs">
                                                <span className="font-medium">{pef.pontoExtra?.nome || 'Ponto extra não encontrado'}</span>
                                                <span className="mx-1 text-gray-400">•</span>
                                                <span className="badge badge-xs badge-outline badge-accent">{pef.funcao?.nome || 'N/A'}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Campanhas - Base: campanha válida + status das ocorrências */}
                        {(() => {
                            const now = new Date();
                            
                            // Get all metas individuais for this user
                            const userMetasIndividuais = metasIndividuais?.filter(mi => 
                                mi.colaborador_id === user.id && mi.ativo
                            ) || [];

                            const campanhasData = [];

                            userMetasIndividuais.forEach(mi => {
                                const campanha = mi.meta?.loja_campanha?.campanha;
                                
                                if (campanha) {
                                    const campanhaInicial = new Date(campanha.data_inicial);
                                    const campanhaFinal = new Date(campanha.data_final);
                                    const metaIndividualFinal = new Date(mi.data_final);
                                    const metaLojaFinal = new Date(mi.meta.data_final);
                                    
                                    // Only show if campaign is currently valid
                                    if (campanhaInicial <= now && campanhaFinal >= now) {
                                        // Check if already added this campaign
                                        let existingCampanha = campanhasData.find(c => c.id === campanha.id);
                                        
                                        if (!existingCampanha) {
                                            existingCampanha = {
                                                id: campanha.id,
                                                nome: campanha.nome,
                                                metasIndividuais: [],
                                                metasLoja: []
                                            };
                                            campanhasData.push(existingCampanha);
                                        }
                                        
                                        // Check meta individual status
                                        const metaIndividualStatus = metaIndividualFinal >= now ? 'válida' : 'vencida';
                                        const metaIndividualColor = metaIndividualFinal >= now ? 'badge-success' : 'badge-error';
                                        
                                        // Check meta da loja status  
                                        const metaLojaStatus = metaLojaFinal >= now ? 'válida' : 'vencida';
                                        const metaLojaColor = metaLojaFinal >= now ? 'badge-success' : 'badge-error';
                                        
                                        existingCampanha.metasIndividuais.push({
                                            status: metaIndividualStatus,
                                            color: metaIndividualColor
                                        });
                                        
                                        existingCampanha.metasLoja.push({
                                            status: metaLojaStatus,
                                            color: metaLojaColor
                                        });
                                    }
                                }
                            });

                            return campanhasData.length > 0 ? (
                                <div className="card bg-base-100 shadow-sm">
                                    <div className="card-body p-2">
                                        <h3 className="text-2xs font-bold flex items-center gap-1 mb-0.5">
                                            <FaTrophy className="text-warning" size={10} />
                                            Campanhas Ativas
                                        </h3>
                                        <div className="divider my-0.5"></div>
                                        
                                        <div className="space-y-2">
                                            {campanhasData.map((campanha) => (
                                                <div key={campanha.id} className="space-y-1">
                                                    {/* Campaign Badge */}
                                                    <div>
                                                        <span className="badge badge-xs badge-success">{campanha.nome}</span>
                                                    </div>
                                                    
                                                    {/* Status das ocorrências */}
                                                    <div className="text-xs space-y-0.5">
                                                        <div className="flex items-center gap-1">
                                                            <span className="text-gray-600">Meta Individual:</span>
                                                            <span className={`badge badge-xs ${campanha.metasIndividuais[0]?.color}`}>
                                                                {campanha.metasIndividuais[0]?.status}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center gap-1">
                                                            <span className="text-gray-600">Meta da Loja:</span>
                                                            <span className={`badge badge-xs ${campanha.metasLoja[0]?.color}`}>
                                                                {campanha.metasLoja[0]?.status}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            ) : null;
                        })()} 

                        {/* Show a message if no data in any category */}
                        {(!user.colaboradores || user.colaboradores.length === 0) &&
                            (!user.vendasCorporativasColaboradores || user.vendasCorporativasColaboradores.length === 0) &&
                            (!user.pontosExtrasColaboradores || user.pontosExtrasColaboradores.length === 0) && (
                                <div className="col-span-3 text-center py-3 text-gray-500">
                                    <FaUserAlt className="mx-auto mb-1" size={16} />
                                    <p className="text-2xs">Este usuário não está associado a nenhuma loja, venda corporativa ou ponto extra.</p>
                                </div>
                            )}
                    </div>



                    {/* User Details - With improved alignment and badges */}
                    <div className="mt-2">
                        <div className="card bg-base-100 shadow-sm">
                            <div className="card-body p-2">
                                <h4 className="text-3xs font-bold flex items-center gap-1 mb-0.5">
                                    <FaUserAlt className="text-info" size={10} />
                                    Detalhes do Usuário
                                </h4>
                                <div className="divider my-0.5"></div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-1">
                                    <div>
                                        <p className="text-[12px] flex">
                                            <span className="font-medium text-primary w-32">Nome Completo:</span>
                                            <span>{user.fullName || 'N/A'}</span>
                                        </p>
                                        <p className="text-[12px] flex">
                                            <span className="font-medium text-primary w-32">Nome de Exibição:</span>
                                            <span>{user.display_name || 'N/A'}</span>
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[12px] flex items-center">
                                            <span className="font-medium text-primary w-16">Status:</span>
                                            <span className={`badge badge-xs ${user.ativo ? 'badge-success' : 'badge-error'}`}>
                                                {user.ativo ? 'Ativo' : 'Inativo'}
                                            </span>
                                        </p>
                                        <p className="text-[12px] flex items-center">
                                            <span className="font-medium text-primary w-16">Admin:</span>
                                            <span className={`badge badge-xs ${user.capacidades?.some(cap => cap.codigo === 'ADMIN') ? 'badge-success' : 'badge-ghost'}`}>
                                                {user.capacidades?.some(cap => cap.codigo === 'ADMIN') ? 'Sim' : 'Não'}
                                            </span>
                                        </p>
                                        <p className="text-[12px] flex items-center">
                                            <span className="font-medium text-primary w-16">Acesso full:</span>
                                            <span className={`badge badge-xs ${user.capacidades?.some(cap => cap.codigo === 'ALL-USERS' || 'ADMIN') ? 'badge-success' : 'badge-ghost'}`}>
                                                {user.capacidades?.some(cap => cap.codigo === 'ALL-USERS' || 'ADMIN') ? 'Sim' : 'Não'}
                                            </span>
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[12px] flex">
                                            <span className="font-medium text-primary w-32">Data de Criação:</span>
                                            <span className="text-gray-600">{user.created_at ? new Date(user.created_at).toLocaleDateString('pt-BR') : 'N/A'}</span>
                                        </p>
                                        <p className="text-[12px] flex">
                                            <span className="font-medium text-primary w-32">Última Atualização:</span>
                                            <span className="text-gray-600">{user.updated_at ? new Date(user.updated_at).toLocaleDateString('pt-BR') : 'N/A'}</span>
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>


                </div>
            );
        }
    }), [handleRowClick, expandedRowId, lojas, metasIndividuais]);

    return (
        <div className="flex flex-col items-center justify-center mt-4 my-4">
            <div className="flex justify-center">
                <div className="overflow-x-auto">
                    {/* Add Export Dropdown here, before the EnhancedDataTable */}
                    <div className="mb-4 flex justify-end">
                        <div className="dropdown dropdown-end">
                            <label tabIndex={0} className="btn btn-sm btn-outline">
                                <FaDownload className="mr-1" /> Exportar
                            </label>
                            <div tabIndex={0} className="dropdown-content z-[1] menu p-3 shadow bg-base-100 rounded-box w-72">
                                <div className="mb-3">
                                    <h3 className="font-medium mb-2">Opções de Exportação</h3>

                                    {/* Group by store toggle */}
                                    <div className="form-control">
                                        <label className="label cursor-pointer justify-start gap-2">
                                            <input
                                                type="checkbox"
                                                className="checkbox checkbox-sm"
                                                checked={exportGroupByStore}
                                                onChange={() => setExportGroupByStore(!exportGroupByStore)}
                                            />
                                            <span className="label-text">Agrupar por loja</span>
                                        </label>
                                    </div>

                                    {/* Store selection (only shown when grouping by store) */}
                                    {exportGroupByStore && (
                                        <div className="form-control mt-2">
                                            <label className="label">
                                                <span className="label-text">Selecionar loja específica</span>
                                            </label>
                                            <select
                                                className="select select-sm select-bordered w-full"
                                                value={exportSelectedLoja}
                                                onChange={(e) => setExportSelectedLoja(e.target.value)}
                                            >
                                                <option value="">Todas as lojas</option>
                                                {lojas?.map(loja => (
                                                    <option key={loja.id} value={loja.id}>{loja.nome}</option>
                                                ))}
                                            </select>
                                        </div>
                                    )}
                                </div>

                                {/* Export buttons */}
                                <div className="flex justify-end gap-2 mt-2">
                                    <AdvancedExportButtons
                                        data={filteredUsers}
                                        fileName="usuarios"
                                        title="Relatório de Usuários"
                                        type="usuarios"
                                        showToast={true}
                                        disabled={isLoading || filteredUsers.length === 0}
                                        filterParams={{
                                            groupByStore: exportGroupByStore,
                                            lojaId: exportSelectedLoja,
                                            searchQuery: searchQuery,
                                            showOnlyActive: showOnlyActive
                                        }}
                                        showOptions={true}
                                        initialServerSide={true}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    <EnhancedDataTable
                        data={filteredUsers}
                        columns={columns}
                        isLoading={isLoading || isUpdating || isDeleting}
                        title="Usuários"
                        titleIcon={<FaUsers size={24} />}
                        subtitle="Gerencie os usuários do sistema"
                        emptyMessage="Nenhum usuário encontrado. Crie um novo usuário para começar."
                        onSearch={setSearchQuery}
                        showActiveFilter={true}
                        activeFilterValue={showOnlyActive}
                        onActiveFilterChange={setShowOnlyActive}

                        // Add these props for store filtering
                        lojaFilterOptions={lojas}
                        lojaFilterValue={selectedLoja}
                        onLojaFilterChange={setSelectedLoja}

                        canCreate={canCreate}
                        onCreateClick={handleNewUser}
                        createButtonLabel="Novo Usuário"
                        expandableConfig={expandableConfig}
                        searchPlaceholder="Buscar usuários..."
                        containerWidth="max-w-6xl"
                        createButtonPosition="top"
                        actions={{
                            // Update these to use the new permission variables
                            canToggleActive: (user) => user.id === currentUser?.id ? canToggleOwnStatus : canToggleOthersStatus,
                            onToggleActive: handleActiveChange,
                            isUpdatingStatus: isUpdating,
                            activeField: 'ativo',

                            canEdit: (user) => user.id === currentUser?.id ? canEditSelf : canEditOthers,
                            onEdit: handleEditClick,
                            editLabel: 'Editar',

                            canDelete,
                            onDelete: handleDeleteClick,
                            isDeleting,
                            deleteLabel: 'Excluir'
                        }}
                    />

                    {/* User Modal */}
                    <UserModal
                        isOpen={isModalOpen}
                        onClose={() => setIsModalOpen(false)}
                        userId={selectedUserId}
                        onSave={handleSaveUser}
                    />
                </div>
            </div>

            {/* Profile Image Modal */}
            {isImageModalOpen && (
                <ComprovanteModal
                    isOpen={isImageModalOpen}
                    onClose={() => setIsImageModalOpen(false)}
                    imageUrl={profileImageUrl}
                    title="Foto de Perfil"
                />
            )}
        </div>
    );

}

