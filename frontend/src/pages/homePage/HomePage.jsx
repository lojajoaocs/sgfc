import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    FaHome, FaUsers, FaFile, FaChartBar, FaTools, FaFileAlt,
    FaCashRegister, FaCalendarAlt, FaStore, FaUserTag, FaSearch,
    FaChevronRight, FaRegClock, FaTrophy, FaExclamationTriangle,
    FaAngleDown, FaAngleUp
} from 'react-icons/fa';
import { GiExpense } from "react-icons/gi";
import { usePermissions } from '../../hooks/usePermissions';
import useUsuarios from '../../hooks/useUsuarios';
import { useDashboard } from '../../hooks/useDashboard';
import Loading from '../../components/Loading';

export default function Dashboard() {
    const navigate = useNavigate();
    const { checkPermission } = usePermissions();
    const { useCurrentUser } = useUsuarios();
    const { data: currentUser } = useCurrentUser();
    const [searchTerm, setSearchTerm] = useState('');
    const [isActivityCollapsed, setIsActivityCollapsed] = useState(false);

    // Use the dashboard hook
    const {
        recentActivity,
        financialSummary,
        storePerformance,
        userMetaProgress,
        isLoading,
        refetchAll
    } = useDashboard();

    // Check if user has permission to view a menu item
    const hasMenuPermission = (permissionCode) => {
        if (!permissionCode) return true;
        return checkPermission([permissionCode, 'ADMIN', 'VIEW-ALL-MENU']);
    };

    // Check if user has permission to view financial summary
    const canViewFinancialSummary = checkPermission(['ADMIN', 'ALL-REGISTRO-CAIXA-VIEW', 'REGISTRO-CAIXA-VIEW']);

    // Check if user has permission to view store performance
    const canViewStorePerformance = checkPermission(['ADMIN', 'ALL-STORE', 'VIEW-STORE-SUMMARY']);

    // Check if user has permission to view recent activity
    const canViewRecentActivity = checkPermission(['ADMIN', 'VIEW-RECENT-ACTIVITY']);

    // Define menu cards based on sidebar menu structure
    const menuCards = [
        {
            title: 'Dashboard',
            icon: <FaHome className="w-6 h-6" />,
            path: '/home/dashboard',
            permission: 'VIEW-MENU-DASHBOARD',
            color: 'bg-gradient-to-br from-blue-500 to-blue-700',
            description: 'Visão geral do sistema'
        },
        {
            title: 'Usuários',
            icon: <FaUsers className="w-6 h-6" />,
            path: '/home/users',
            permission: 'VIEW-MENU-USERS',
            color: 'bg-gradient-to-br from-purple-500 to-purple-700',
            description: 'Gerenciar usuários do sistema'
        },
        {
            title: 'Relatórios',
            icon: <FaFile className="w-6 h-6" />,
            path: '/reports/sales',
            permission: 'VIEW-MENU-REPORTS',
            color: 'bg-gradient-to-br from-green-500 to-green-700',
            description: 'Relatórios e análises'
        },
        {
            title: 'Estatísticas',
            icon: <FaChartBar className="w-6 h-6" />,
            path: '/statistics',
            permission: 'VIEW-MENU-STATISTICS',
            color: 'bg-gradient-to-br from-yellow-500 to-yellow-700',
            description: 'Estatísticas e gráficos'
        },
        {
            title: 'Configurações',
            icon: <FaTools className="w-6 h-6" />,
            path: '/settings',
            permission: 'VIEW-MENU-SETTINGS',
            color: 'bg-gradient-to-br from-gray-500 to-gray-700',
            description: 'Configurações do sistema'
        },
        {
            title: 'Cadastros',
            icon: <FaFileAlt className="w-6 h-6" />,
            path: '/home/users',
            permission: 'VIEW-MENU-CADASTROS',
            color: 'bg-gradient-to-br from-indigo-500 to-indigo-700',
            description: 'Gerenciar cadastros do sistema'
        },
        {
            title: 'Caixas',
            icon: <FaCashRegister className="w-6 h-6" />,
            path: '/home/registros-caixas',
            permission: 'VIEW-MENU-CAIXAS',
            color: 'bg-gradient-to-br from-red-500 to-red-700',
            description: 'Gerenciar registros de caixa'
        },
        {
            title: 'Despesas',
            icon: <GiExpense className="w-6 h-6" />,
            path: '/home/registros-despesas',
            permission: 'VIEW-MENU-DESPESAS',
            color: 'bg-gradient-to-br from-pink-500 to-pink-700',
            description: 'Gerenciar despesas'
        },
    ];

    // Filter menu cards based on search term and permissions
    const filteredMenuCards = menuCards.filter(card =>
        hasMenuPermission(card.permission) &&
        (card.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            card.description.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    // Get activity icon based on type
    const getActivityIcon = (type) => {
        switch (type) {
            case 'caixa':
                return <FaCashRegister className="text-green-500" />;
            case 'despesa':
                return <GiExpense className="text-red-500" />;
            case 'user':
                return <FaUsers className="text-blue-500" />;
            default:
                return <FaCalendarAlt className="text-gray-500" />;
        }
    };

    // Render user's meta progress card - More compact version
    const renderMetaProgressCard = () => {
        const meta = userMetaProgress?.metaIndividual;

        if (!meta) {
            return (
                <div className="card bg-base-100 shadow-lg">
                    <div className="card-body p-3">
                        <div className="flex items-center gap-2">
                            <FaExclamationTriangle className="text-yellow-500" />
                            <h3 className="text-md font-medium">Nenhuma meta ativa</h3>
                        </div>
                        <p className="text-xs text-gray-600">Você não possui metas individuais ativas para o período atual.</p>
                    </div>
                </div>
            );
        }

        // Determine color based on achievement level
        let progressColor = "bg-primary";
        let statusText = "Meta em andamento";
        let statusIcon = <FaChartBar className="text-primary" />;

        if (meta.achievement_level === "desafio") {
            progressColor = "bg-warning";
            statusText = "Desafio atingido!";
            statusIcon = <FaTrophy className="text-warning" />;
        } else if (meta.achievement_level === "super") {
            progressColor = "bg-success";
            statusText = "Super meta atingida!";
            statusIcon = <FaTrophy className="text-success" />;
        }

        return (
            <div className="card bg-base-100 shadow-lg">
                <div className="card-body p-3">
                    <div className="flex justify-between items-center">
                        <div>
                            <h3 className="text-md font-medium text-primary">{meta.meta_nome}</h3>
                            <p className="text-xs text-gray-600">{meta.loja_nome} • {meta.campanha_nome}</p>
                        </div>
                        <div className="flex items-center gap-1 text-xs">
                            {statusIcon}
                            <span>{statusText}</span>
                        </div>
                    </div>

                    <div className="mt-2">
                        <div className="flex justify-between text-xs mb-1">
                            <span>Progresso: {meta.progresso}%</span>
                            <span className="font-medium">{meta.valor_realizado} / {meta.valor_meta}</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                            <div className={`${progressColor} h-2 rounded-full`} style={{ width: `${meta.progresso}%` }}></div>
                        </div>
                    </div>

                    <div className="flex justify-between mt-2 text-xs">
                        <div>
                            <span className="text-gray-600">Desafio: </span>
                            <span className="font-medium">{meta.desafio_valor}</span>
                        </div>
                        <div>
                            <span className="text-gray-600">Super Meta: </span>
                            <span className="font-medium">{meta.super_meta_valor}</span>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="container mx-auto px-4 py-6 max-w-7xl">
            {/* Welcome Section */}
            <div className="mb-8">
                <h1 className="text-2xl md:text-3xl font-bold text-primary">
                    Bem-vindo, {currentUser?.username || 'Usuário'}!
                </h1>
                <p className="text-gray-600 mt-1">
                    {new Date().toLocaleDateString('pt-BR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
            </div>

            {/* Search Bar */}
            <div className="relative mb-8">
                <div className="flex items-center bg-base-200 rounded-lg px-4 py-2">
                    <FaSearch className="text-gray-400 mr-3" />
                    <input
                        type="text"
                        placeholder="Buscar funcionalidades..."
                        className="bg-transparent border-none focus:outline-none w-full text-base-content"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            {isLoading ? (
                <Loading />
            ) : (
                <>
                    {/* User's Meta Progress */}
                    <div className="mb-6">
                        <h2 className="text-xl font-bold mb-3 text-base-content">Sua Meta Individual</h2>
                        {renderMetaProgressCard()}
                    </div>

                    {/* Financial Summary Cards - Only for users with appropriate permissions */}
                    {canViewFinancialSummary && (
                        <>
                            <h2 className="text-xl font-bold mb-3 text-base-content">Resumo Financeiro</h2>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                                <div className="card bg-gradient-to-br from-green-500 to-green-700 text-white shadow-lg">
                                    <div className="card-body p-4">
                                        <div className="flex items-center gap-3">
                                            <FaRegClock className="text-white w-6 h-6" />
                                            <div>
                                                <h2 className="card-title text-sm font-medium opacity-80">Hoje</h2>
                                                <p className="text-xl font-bold">{financialSummary.today}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="card bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-lg">
                                    <div className="card-body p-4">
                                        <div className="flex items-center gap-3">
                                            <FaChartBar className="text-white w-6 h-6" />
                                            <div>
                                                <h2 className="card-title text-sm font-medium opacity-80">Esta Semana</h2>
                                                <p className="text-xl font-bold">{financialSummary.week}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="card bg-gradient-to-br from-purple-500 to-purple-700 text-white shadow-lg">
                                    <div className="card-body p-4">
                                        <div className="flex items-center gap-3">
                                            <FaStore className="text-white w-6 h-6" />
                                            <div>
                                                <h2 className="card-title text-sm font-medium opacity-80">Este Mês</h2>
                                                <p className="text-xl font-bold">{financialSummary.month}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}

                    {/* Main Menu Cards */}
                    <h2 className="text-xl font-bold mb-3 text-base-content">Acesso Rápido</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-6">
                        {filteredMenuCards.length > 0 ? (
                            filteredMenuCards.map((card, index) => (
                                <div
                                    key={index}
                                    className={`card shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer ${card.color} text-white`}
                                    onClick={() => navigate(card.path)}
                                >
                                    <div className="card-body p-4">
                                        <div className="flex justify-between items-center">
                                            {card.icon}
                                            <FaChevronRight className="opacity-70" />
                                        </div>
                                        <h2 className="card-title mt-3 text-lg">{card.title}</h2>
                                        <p className="text-sm opacity-80">{card.description}</p>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="col-span-full text-center py-6">
                                <p className="text-gray-500">Nenhuma funcionalidade encontrada para "{searchTerm}"</p>
                            </div>
                        )}
                    </div>

                    {/* Recent Activity - Now Collapsible - Only for users with appropriate permissions */}
                    {canViewRecentActivity && (
                        <div className="mb-6">
                            <div
                                className="flex justify-between items-center mb-3 cursor-pointer"
                                onClick={() => setIsActivityCollapsed(!isActivityCollapsed)}
                            >
                                <h2 className="text-xl font-bold text-base-content flex items-center gap-2">
                                    Atividade Recente
                                    {isActivityCollapsed ? <FaAngleDown /> : <FaAngleUp />}
                                </h2>
                                <button
                                    className="btn btn-sm btn-ghost"
                                    onClick={(e) => {
                                        e.stopPropagation(); // Prevent collapse toggle
                                        refetchAll();
                                    }}
                                >
                                    Atualizar
                                </button>
                            </div>

                            {!isActivityCollapsed && (
                                <div className="card bg-base-100 shadow-lg">
                                    <div className="card-body p-0">
                                        {recentActivity.length > 0 ? (
                                            recentActivity.map((activity) => (
                                                <div key={activity.id} className="p-3 border-b border-base-200 hover:bg-base-200 transition-colors">
                                                    <div className="flex items-start">
                                                        <div className="bg-base-200 p-2 rounded-full flex items-center justify-center mr-3">
                                                            {getActivityIcon(activity.type)}
                                                        </div>
                                                        <div className="flex-1">
                                                            <div className="flex justify-between items-start">
                                                                <h3 className="font-medium text-base-content">{activity.title}</h3>
                                                                <span className="text-xs text-gray-500">{activity.relativeTime}</span>
                                                            </div>
                                                            <p className="text-sm text-gray-600 mt-1">
                                                                {activity.user} • {activity.store}
                                                            </p>
                                                            {activity.description && (
                                                                <p className="text-xs text-gray-500 mt-1">
                                                                    {activity.description}
                                                                </p>
                                                            )}
                                                            {activity.amount && (
                                                                <p className={`text-sm font-medium mt-1 ${activity.raw_amount > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                                                    {activity.amount}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="p-6 text-center">
                                                <p className="text-gray-500">Nenhuma atividade recente encontrada</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Store Overview Section - Only for users with appropriate permissions */}
                    {canViewStorePerformance && storePerformance && storePerformance.length > 0 && (
                        <>
                            <h2 className="text-xl font-bold mt-6 mb-3 text-base-content">Visão Geral das Lojas</h2>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                                {storePerformance.map((store) => {
                                    // Determine color based on progress
                                    let progressColor = "bg-primary";
                                    if (store.progresso >= 100) {
                                        progressColor = "bg-success";
                                    } else if (store.progresso >= 75) {
                                        progressColor = "bg-warning";
                                    }

                                    return (
                                        <div key={store.id} className="card bg-base-100 shadow-lg">
                                            <div className="card-body p-4">
                                                <div className="flex items-center gap-3 mb-2">
                                                    <FaStore className="text-primary w-6 h-6" />
                                                    <h3 className="text-lg font-medium text-primary">{store.nome}</h3>
                                                </div>
                                                <p className="text-xl font-bold">{store.valor_realizado}</p>
                                                <div className="mt-2">
                                                    <div className="flex justify-between text-sm mb-1">
                                                        <span>Meta mensal</span>
                                                        <span>{store.progresso}%</span>
                                                    </div>
                                                    {/* Progress bar with actual content */}
                                                    <div className="w-full bg-gray-200 rounded-full h-2.5">
                                                        <div
                                                            className={`${progressColor} h-2.5 rounded-full`}
                                                            style={{ width: `${Math.min(store.progresso, 100)}%` }}
                                                        ></div>
                                                    </div>
                                                </div>
                                                <div className="card-actions justify-end mt-3">
                                                    <button
                                                        className="btn btn-sm btn-outline btn-primary"
                                                        onClick={() => navigate(`/home/lojas/${store.id}`)}
                                                    >
                                                        Ver detalhes
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </>
                    )}

                    {/* Quick Actions Section */}
                    <h2 className="text-xl font-bold mt-6 mb-3 text-base-content">Ações Rápidas</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-6">
                        {/* Only show actions the user has permission to access */}
                        {hasMenuPermission('VIEW-MENU-CAIXAS-REGISTROS') && (
                            <button
                                className="card bg-base-100 shadow-lg hover:shadow-xl transition-all p-3 flex flex-col items-center justify-center gap-2"
                                onClick={() => navigate('/home/registros-caixas')}
                            >
                                <FaCashRegister className="text-primary text-2xl" />
                                <span className="text-sm text-center">Novo Caixa</span>
                            </button>
                        )}

                        {hasMenuPermission('VIEW-MENU-DESPESAS-REGISTROS') && (
                            <button
                                className="card bg-base-100 shadow-lg hover:shadow-xl transition-all p-3 flex flex-col items-center justify-center gap-2"
                                onClick={() => navigate('/home/registros-despesas')}
                            >
                                <GiExpense className="text-red-500 text-2xl" />
                                <span className="text-sm text-center">Nova Despesa</span>
                            </button>
                        )}

                        {hasMenuPermission('VIEW-MENU-USERS-ALL') && (
                            <button
                                className="card bg-base-100 shadow-lg hover:shadow-xl transition-all p-3 flex flex-col items-center justify-center gap-2"
                                onClick={() => navigate('/home/users')}
                            >
                                <FaUsers className="text-blue-500 text-2xl" />
                                <span className="text-sm text-center">Usuários</span>
                            </button>
                        )}

                        {hasMenuPermission('VIEW-MENU-REPORTS-SALES') && (
                            <button
                                className="card bg-base-100 shadow-lg hover:shadow-xl transition-all p-3 flex flex-col items-center justify-center gap-2"
                                onClick={() => navigate('/reports/sales')}
                            >
                                <FaFile className="text-green-500 text-2xl" />
                                <span className="text-sm text-center">Relatórios</span>
                            </button>
                        )}

                        {hasMenuPermission('VIEW-MENU-CADASTROS-LOJAS') && (
                            <button
                                className="card bg-base-100 shadow-lg hover:shadow-xl transition-all p-3 flex flex-col items-center justify-center gap-2"
                                onClick={() => navigate('/home/lojas')}
                            >
                                <FaStore className="text-purple-500 text-2xl" />
                                <span className="text-sm text-center">Lojas</span>
                            </button>
                        )}

                        {hasMenuPermission('VIEW-MENU-CADASTROS-CAMPANHAS') && (
                            <button
                                className="card bg-base-100 shadow-lg hover:shadow-xl transition-all p-3 flex flex-col items-center justify-center gap-2"
                                onClick={() => navigate('/home/campanhas')}
                            >
                                <FaCalendarAlt className="text-yellow-500 text-2xl" />
                                <span className="text-sm text-center">Campanhas</span>
                            </button>
                        )}
                    </div>
                </>
            )}

            {/* Footer */}
            <div className="mt-8 text-center text-gray-500 text-sm">
                <p>© {new Date().getFullYear()} Sistema GFC - Todos os direitos reservados</p>
            </div>
        </div>
    );
}

