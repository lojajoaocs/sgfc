import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    FaChartBar, FaUser, FaStore, FaMoneyBillWave, FaArrowLeft,
    FaCalendarAlt, FaFilter, FaDownload, FaTrophy, FaCheck
} from 'react-icons/fa';
import { GiExpense } from 'react-icons/gi';
import { useAdminDashboard } from '../../hooks/useAdminDashboard';
import { useUsuarios } from '../../hooks/useUsuarios';
import { formatCurrency } from '../../utils/formattDateCurrency';
import LineChart from '../../components/charts/LineChart';
import BarChart from '../../components/charts/BarChart';
import StatCard from '../../components/charts/StatCard';
import ProfileImage from '../../components/common/ProfileImage';

export default function UserPerformancePage() {
    const { userId } = useParams();
    const navigate = useNavigate();

    // State for filters
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

    // Get user details
    const { useUserById } = useUsuarios();
    const { data: user, isLoading: isLoadingUser } = useUserById(userId);

    // Get user performance data using the hook
    const {
        data: userData,
        isLoading,
        error
    } = useAdminDashboard().useUserPerformance(userId, { year: selectedYear });

    // Prepare chart data for monthly performance
    const monthlyPerformanceData = {
        labels: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'],
        datasets: [
            {
                label: 'Vendas',
                data: userData?.userMonthlyPerformance?.map(month => month.revenue) || [],
                backgroundColor: 'rgba(53, 162, 235, 0.5)',
                borderColor: 'rgb(53, 162, 235)',
                borderWidth: 1
            },
            {
                label: 'Meta',
                data: userData?.userMonthlyPerformance?.map(month => month.target || 0) || [],
                backgroundColor: 'rgba(255, 159, 64, 0.5)',
                borderColor: 'rgb(255, 159, 64)',
                borderWidth: 1,
                borderDash: [5, 5],
                type: 'line'
            }
        ]
    };

    // Prepare chart data for meta achievement
    const metaAchievementData = {
        labels: userData?.metaAchievement?.map(meta => meta.meta_name) || [],
        datasets: [
            {
                label: 'Valor Realizado',
                data: userData?.metaAchievement?.map(meta => meta.valor_realizado) || [],
                backgroundColor: 'rgba(53, 162, 235, 0.5)',
                borderColor: 'rgb(53, 162, 235)',
                borderWidth: 1
            },
            {
                label: 'Meta',
                data: userData?.metaAchievement?.map(meta => meta.valor_meta) || [],
                backgroundColor: 'rgba(255, 99, 132, 0.5)',
                borderColor: 'rgb(255, 99, 132)',
                borderWidth: 1
            },
            {
                label: 'Super Meta',
                data: userData?.metaAchievement?.map(meta => meta.valor_meta * (1 + meta.super_meta_percentual / 100)) || [],
                backgroundColor: 'rgba(75, 192, 192, 0.5)',
                borderColor: 'rgb(75, 192, 192)',
                borderWidth: 1
            }
        ]
    };

    // Handle export data
    const handleExportData = (format) => {
        // Implementation for exporting data
        console.log(`Exporting data in ${format} format`);
    };

    if (isLoading || isLoadingUser) {
        return (
            <div className="container mx-auto px-4 py-6 max-w-7xl flex items-center justify-center h-screen">
                <span className="loading loading-spinner loading-lg"></span>
            </div>
        );
    }

    if (error || !user) {
        return (
            <div className="container mx-auto px-4 py-6 max-w-7xl">
                <div className="alert alert-error">
                    <div>
                        <span>Erro ao carregar dados do usuário. Por favor, tente novamente.</span>
                        <button className="btn btn-sm btn-primary ml-4" onClick={() => navigate('/admin-dashboard')}>
                            Voltar para Dashboard
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="container mx-auto px-4 py-6 max-w-7xl">
            {/* Page Header */}
            <div className="flex justify-between items-center mb-8">
                <div>
                    <button
                        className="btn btn-ghost btn-sm mb-2"
                        onClick={() => navigate('/admin-dashboard')}
                    >
                        <FaArrowLeft className="mr-2" /> Voltar para Dashboard
                    </button>
                    <div className="flex items-center gap-4">
                        <ProfileImage
                            publicId={user.profile_img}
                            size="w-16 h-16"
                            className="ring ring-primary ring-offset-base-100 ring-offset-2"
                        />
                        <div>
                            <h1 className="text-2xl md:text-3xl font-bold text-primary">
                                {user.username}
                            </h1>
                            <p className="text-gray-600">
                                {user.email} • {user.colaboradores?.[0]?.funcao?.nome || "Sem função"}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <div className="form-control">
                        <select
                            className="select select-bordered"
                            value={selectedYear}
                            onChange={(e) => setSelectedYear(Number(e.target.value))}
                        >
                            {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map(year => (
                                <option key={year} value={year}>{year}</option>
                            ))}
                        </select>
                    </div>

                    <div className="dropdown dropdown-end">
                        <label tabIndex={0} className="btn btn-outline">
                            <FaDownload className="mr-2" /> Exportar
                        </label>
                        <ul tabIndex={0} className="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-52">
                            <li><a onClick={() => handleExportData('excel')}>Excel</a></li>
                            <li><a onClick={() => handleExportData('pdf')}>PDF</a></li>
                            <li><a onClick={() => handleExportData('csv')}>CSV</a></li>
                        </ul>
                    </div>
                </div>
            </div>

            {/* User Info Card */}
            <div className="card bg-base-100 shadow-lg mb-8">
                <div className="card-body">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <h3 className="text-lg font-semibold mb-2">Informações do Usuário</h3>
                            <p className="text-sm"><span className="font-medium">Nome Completo:</span> {user.fullName || 'N/A'}</p>
                            <p className="text-sm"><span className="font-medium">Status:</span>
                                <span className={`ml-2 badge ${user.ativo ? 'badge-success' : 'badge-error'}`}>
                                    {user.ativo ? 'Ativo' : 'Inativo'}
                                </span>
                            </p>
                            <p className="text-sm"><span className="font-medium">Criado em:</span> {new Date(user.created_at).toLocaleDateString('pt-BR')}</p>
                        </div>

                        <div>
                            <h3 className="text-lg font-semibold mb-2">Lojas</h3>
                            {user.colaboradores && user.colaboradores.length > 0 ? (
                                <div className="space-y-1">
                                    {user.colaboradores.map((colaborador, index) => (
                                        <div key={index} className="flex items-center text-sm">
                                            <FaStore className="text-primary mr-2" size={12} />
                                            <span>{colaborador.loja?.nome || 'Loja não encontrada'}</span>
                                            {user.loja_padrao_id === colaborador.loja_id && (
                                                <span className="badge badge-primary badge-sm ml-2">Padrão</span>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-sm text-gray-500">Usuário não está associado a nenhuma loja</p>
                            )}
                        </div>

                        <div>
                            <h3 className="text-lg font-semibold mb-2">Permissões</h3>
                            <div className="flex flex-wrap gap-1">
                                {user.capacidades && user.capacidades.length > 0 ? (
                                    user.capacidades.map((capacidade, index) => (
                                        <span key={index} className="badge badge-outline">{capacidade.nome}</span>
                                    ))
                                ) : (
                                    <p className="text-sm text-gray-500">Usuário não possui permissões específicas</p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <StatCard
                    title="Vendas Totais"
                    value={formatCurrency(userData?.summary?.totalRevenue || 0)}
                    icon={<FaMoneyBillWave size={24} />}
                    previousValue={userData?.summary?.previousYearRevenue || 0}
                    percentChange={userData?.summary?.revenueTrend}
                    isLoading={isLoading}
                    valueColor="text-primary"
                    iconColor="text-primary"
                    description={`Vendas totais em ${selectedYear}`}
                />

                <StatCard
                    title="Transações"
                    value={userData?.summary?.transactionCount || 0}
                    icon={<FaStore size={24} />}
                    previousValue={userData?.summary?.previousYearTransactionCount || 0}
                    percentChange={userData?.summary?.transactionCountTrend}
                    isLoading={isLoading}
                    valueColor="text-secondary"
                    iconColor="text-secondary"
                    description="Número total de transações"
                />

                <StatCard
                    title="Ticket Médio"
                    value={formatCurrency(userData?.summary?.averageTicket || 0)}
                    icon={<FaChartBar size={24} />}
                    previousValue={userData?.summary?.previousYearAverageTicket || 0}
                    percentChange={userData?.summary?.ticketTrend}
                    isLoading={isLoading}
                    valueColor="text-accent"
                    iconColor="text-accent"
                    description="Valor médio por transação"
                />

                <StatCard
                    title="Metas Atingidas"
                    value={`${userData?.summary?.metasAchieved || 0}/${userData?.summary?.totalMetas || 0}`}
                    icon={<FaTrophy size={24} />}
                    percentChange={userData?.summary?.totalMetas > 0 ? (userData?.summary?.metasAchieved / userData?.summary?.totalMetas) * 100 : 0}
                    isLoading={isLoading}
                    valueColor="text-success"
                    iconColor="text-success"
                    description="Metas atingidas no período"
                    showPercentInValue={true}
                />
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                <BarChart
                    title="Desempenho Mensal vs Meta"
                    icon={<FaCalendarAlt className="text-primary" />}
                    data={monthlyPerformanceData}
                    isLoading={isLoading}
                    description="Vendas mensais comparadas com a meta"
                    height="350px"
                    onExport={() => handleExportData('chart-monthly')}
                />

                <BarChart
                    title="Atingimento de Metas"
                    icon={<FaTrophy className="text-secondary" />}
                    data={metaAchievementData}
                    isLoading={isLoading}
                    description="Desempenho em relação às metas"
                    height="350px"
                    onExport={() => handleExportData('chart-meta-achievement')}
                />
            </div>

            {/* Meta Details Section */}
            <div className="card bg-base-100 shadow-lg mb-8">
                <div className="card-body">
                    <h2 className="card-title text-lg flex items-center gap-2 mb-4">
                        <FaTrophy className="text-primary" />
                        Detalhes das Metas
                    </h2>

                    {isLoading ? (
                        <div className="flex items-center justify-center h-64">
                            <span className="loading loading-spinner loading-lg"></span>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="table table-zebra w-full">
                                <thead>
                                    <tr>
                                        <th>Meta</th>
                                        <th>Período</th>
                                        <th>Valor Meta</th>
                                        <th>Valor Realizado</th>
                                        <th>% Atingido</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {userData?.metaAchievement?.map((meta, index) => (
                                        <tr key={index}>
                                            <td>{meta.meta_name}</td>
                                            <td>
                                                {new Date(meta.data_inicial).toLocaleDateString('pt-BR')} a {new Date(meta.data_final).toLocaleDateString('pt-BR')}
                                            </td>
                                            <td>{formatCurrency(meta.valor_meta)}</td>
                                            <td>{formatCurrency(meta.valor_realizado)}</td>
                                            <td>
                                                <div className="flex items-center gap-1">
                                                    <progress
                                                        className={`progress w-16 h-2 ${meta.is_super_meta
                                                                ? 'progress-success'
                                                                : meta.is_achieved
                                                                    ? 'progress-primary'
                                                                    : 'progress-error'
                                                            }`}
                                                        value={Math.min(meta.percent_achieved, 150)}
                                                        max="150"
                                                    ></progress>
                                                    <span>{meta.percent_achieved.toFixed(1)}%</span>
                                                </div>
                                            </td>
                                            <td>
                                                {meta.is_super_meta ? (
                                                    <span className="badge badge-success gap-1">
                                                        <FaTrophy size={10} /> Super Meta
                                                    </span>
                                                ) : meta.is_achieved ? (
                                                    <span className="badge badge-primary gap-1">
                                                        <FaCheck size={10} /> Meta Atingida
                                                    </span>
                                                ) : (
                                                    <span className="badge badge-outline">Não atingida</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* Monthly Breakdown Section */}
            <div className="card bg-base-100 shadow-lg mb-8">
                <div className="card-body">
                    <h2 className="card-title text-lg flex items-center gap-2 mb-4">
                        <FaCalendarAlt className="text-primary" />
                        Detalhamento Mensal
                    </h2>

                    {isLoading ? (
                        <div className="flex items-center justify-center h-64">
                            <span className="loading loading-spinner loading-lg"></span>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="table table-zebra w-full">
                                <thead>
                                    <tr>
                                        <th>Mês</th>
                                        <th>Vendas</th>
                                        <th>Meta</th>
                                        <th>% Atingido</th>
                                        <th>Transações</th>
                                        <th>Ticket Médio</th>
                                        <th>Loja</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {userData?.userMonthlyPerformance?.map((month, index) => (
                                        <tr key={index}>
                                            <td>{['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'][index]}</td>
                                            <td>{formatCurrency(month.revenue)}</td>
                                            <td>{formatCurrency(month.target || 0)}</td>
                                            <td>
                                                {month.target ? (
                                                    <div className="flex items-center gap-1">
                                                        <progress
                                                            className={`progress w-12 h-2 ${(month.revenue / month.target) >= 1.5
                                                                    ? 'progress-success'
                                                                    : (month.revenue / month.target) >= 1
                                                                        ? 'progress-primary'
                                                                        : 'progress-error'
                                                                }`}
                                                            value={Math.min((month.revenue / month.target) * 100, 150)}
                                                            max="150"
                                                        ></progress>
                                                        <span>{((month.revenue / month.target) * 100).toFixed(1)}%</span>
                                                    </div>
                                                ) : 'N/A'}
                                            </td>
                                            <td>{month.transaction_count}</td>
                                            <td>{formatCurrency(month.average_ticket)}</td>
                                            <td>{month.store_name || 'Todas'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot>
                                    <tr className="font-bold">
                                        <td>Total</td>
                                        <td>{formatCurrency(userData?.summary?.totalRevenue || 0)}</td>
                                        <td>{formatCurrency(userData?.summary?.totalTarget || 0)}</td>
                                        <td>
                                            {userData?.summary?.totalTarget ? (
                                                <div className="flex items-center gap-1">
                                                    <progress
                                                        className={`progress w-12 h-2 ${(userData.summary.totalRevenue / userData.summary.totalTarget) >= 1.5
                                                                ? 'progress-success'
                                                                : (userData.summary.totalRevenue / userData.summary.totalTarget) >= 1
                                                                    ? 'progress-primary'
                                                                    : 'progress-error'
                                                            }`}
                                                        value={Math.min((userData.summary.totalRevenue / userData.summary.totalTarget) * 100, 150)}
                                                        max="150"
                                                    ></progress>
                                                    <span>{((userData.summary.totalRevenue / userData.summary.totalTarget) * 100).toFixed(1)}%</span>
                                                </div>
                                            ) : 'N/A'}
                                        </td>
                                        <td>{userData?.summary?.transactionCount || 0}</td>
                                        <td>{formatCurrency(userData?.summary?.averageTicket || 0)}</td>
                                        <td>-</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* Footer */}
            <div className="mt-12 text-center text-gray-500 text-sm">
                <p>© {new Date().getFullYear()} Sistema GFC - Análise de Desempenho do Usuário</p>
            </div>
        </div>
    );
}

