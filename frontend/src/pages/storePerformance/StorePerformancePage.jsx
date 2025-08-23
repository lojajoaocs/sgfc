import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    FaChartBar, FaStore, FaUsers, FaMoneyBillWave, FaArrowLeft,
    FaCalendarAlt, FaFilter, FaDownload, FaCreditCard, FaChevronRight
} from 'react-icons/fa';
import { GiExpense } from "react-icons/gi";
import { useLojas } from '../../hooks/useLojas';
import { formatCurrency, safeFormatDateForDisplay } from '../../utils/formattDateCurrency';
import { toast } from 'react-toastify';
import { usePermissions } from '../../hooks/usePermissions';
import { useStorePerformance } from '../../hooks/useStorePerformance';
import AdvancedExportButtons from '../../components/export/AdvancedExportButtons';
import BarChart from '../../components/charts/BarChart';
import PieChart from '../../components/charts/PieChart';
import LineChart from '../../components/charts/LineChart';
import StatCard from '../../components/charts/StatCard';

export default function StorePerformancePage() {
    const { storeId } = useParams();
    const navigate = useNavigate();
    const { checkPermission } = usePermissions();

    // Check if user has permission to view this page
    const hasPermission = checkPermission(['VIEW-STORE-PERFORMANCE', 'ADMIN', 'VIEW-ALL-MENU']);

    // Get store details
    const { lojas, isLoading: isLoadingLojas } = useLojas();
    const store = lojas?.find(loja => loja.id === storeId);

    // Get store performance data
    const {
        performanceData,
        employeesData,
        paymentMethodsData,
        filters,
        isLoading,
        error,
        updateFilters,
        handleDateRangeChange,
        refetchAllData
    } = useStorePerformance(storeId);

    // Check permission
    useEffect(() => {
        if (!hasPermission) {
            toast.error('Você não tem permissão para acessar esta página');
            navigate('/home/dashboard');
        }
    }, [hasPermission, navigate]);

    if (!hasPermission) {
        return null;
    }

    if (isLoading || isLoadingLojas) {
        return (
            <div className="container mx-auto px-4 py-6 max-w-7xl flex items-center justify-center h-screen">
                <span className="loading loading-spinner loading-lg"></span>
            </div>
        );
    }

    if (error || !store) {
        return (
            <div className="container mx-auto px-4 py-6 max-w-7xl">
                <div className="alert alert-error">
                    <div>
                        <span>Erro ao carregar dados da loja. Por favor, tente novamente.</span>
                        <button className="btn btn-sm btn-primary ml-4" onClick={() => navigate('/home/dashboard')}>
                            Voltar para Dashboard
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // Use real data or fallback to mock data if needed
    const data = {
        summary: performanceData?.summary || {
            revenue: 125750.50,
            expenses: 78450.25,
            netProfit: 47300.25,
            transactions: 1250,
            averageTicket: 100.60,
            revenueTrend: 12.5,
            expenseTrend: 8.2,
            profitTrend: 15.8,
            ticketTrend: 3.2
        },
        topEmployees: employeesData || [
            { id: '1', name: 'João Silva', revenue: 42000, transactions: 210 },
            { id: '2', name: 'Maria Oliveira', revenue: 38500, transactions: 195 },
            { id: '3', name: 'Carlos Santos', revenue: 32000, transactions: 160 }
        ],
        paymentMethods: paymentMethodsData || [
            { method: 'Cartão de Crédito', amount: 75450.30, percentage: 60 },
            { method: 'Dinheiro', amount: 25150.10, percentage: 20 },
            { method: 'Pix', amount: 18750.05, percentage: 15 },
            { method: 'Outros', amount: 6400.05, percentage: 5 }
        ],
        monthlyData: performanceData?.monthlyData || [
            { month: 'Jan', revenue: 98500, expenses: 65200, profit: 33300, transactions: 985 },
            { month: 'Fev', revenue: 105200, expenses: 68400, profit: 36800, transactions: 1052 },
            { month: 'Mar', revenue: 112800, expenses: 72500, profit: 40300, transactions: 1128 },
            { month: 'Abr', revenue: 118500, expenses: 75800, profit: 42700, transactions: 1185 },
            { month: 'Mai', revenue: 125750, expenses: 78450, profit: 47300, transactions: 1250 }
        ]
    };

    // Prepare data for monthly performance chart
    const monthlyChartData = {
        labels: data.monthlyData.map(item => item.month),
        datasets: [
            {
                label: 'Receita',
                data: data.monthlyData.map(item => item.revenue),
                backgroundColor: 'rgba(53, 162, 235, 0.5)',
                borderColor: 'rgb(53, 162, 235)',
                borderWidth: 1
            },
            {
                label: 'Despesas',
                data: data.monthlyData.map(item => item.expenses),
                backgroundColor: 'rgba(255, 99, 132, 0.5)',
                borderColor: 'rgb(255, 99, 132)',
                borderWidth: 1
            },
            {
                label: 'Lucro',
                data: data.monthlyData.map(item => item.profit),
                backgroundColor: 'rgba(75, 192, 192, 0.5)',
                borderColor: 'rgb(75, 192, 192)',
                borderWidth: 1
            }
        ]
    };

    // Prepare data for payment methods chart
    const paymentMethodsPieChartData = {
        labels: data.paymentMethods.map(item => item.method),
        datasets: [
            {
                data: data.paymentMethods.map(item => item.amount),
                backgroundColor: [
                    'rgba(53, 162, 235, 0.7)',
                    'rgba(255, 99, 132, 0.7)',
                    'rgba(75, 192, 192, 0.7)',
                    'rgba(255, 206, 86, 0.7)'
                ],
                borderColor: [
                    'rgb(53, 162, 235)',
                    'rgb(255, 99, 132)',
                    'rgb(75, 192, 192)',
                    'rgb(255, 206, 86)'
                ],
                borderWidth: 1
            }
        ]
    };

    return (
        <div className="container mx-auto px-4 py-6 max-w-7xl">
            {/* Page Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                <div>
                    <button
                        className="btn btn-ghost btn-sm mb-2"
                        onClick={() => navigate('/home/dashboard')}
                    >
                        <FaArrowLeft className="mr-2" /> Voltar para Dashboard
                    </button>
                    <h1 className="text-2xl md:text-3xl font-bold text-primary flex items-center gap-2">
                        <FaStore /> {store.nome}
                    </h1>
                    <p className="text-gray-600 mt-1">
                        Análise de desempenho da loja • {safeFormatDateForDisplay(filters.startDate)} a {safeFormatDateForDisplay(filters.endDate)}
                    </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                    <div className="join">
                        <button
                            className={`join-item btn btn-sm ${filters.dateRange === 'day' ? 'btn-primary' : 'btn-outline'}`}
                            onClick={() => handleDateRangeChange('day')}
                        >
                            Dia
                        </button>
                        <button
                            className={`join-item btn btn-sm ${filters.dateRange === 'week' ? 'btn-primary' : 'btn-outline'}`}
                            onClick={() => handleDateRangeChange('week')}
                        >
                            Semana
                        </button>
                        <button
                            className={`join-item btn btn-sm ${filters.dateRange === 'month' ? 'btn-primary' : 'btn-outline'}`}
                            onClick={() => handleDateRangeChange('month')}
                        >
                            Mês
                        </button>
                        <button
                            className={`join-item btn btn-sm ${filters.dateRange === 'year' ? 'btn-primary' : 'btn-outline'}`}
                            onClick={() => handleDateRangeChange('year')}
                        >
                            Ano
                        </button>
                        <button
                            className={`join-item btn btn-sm ${filters.dateRange === 'custom' ? 'btn-primary' : 'btn-outline'}`}
                            onClick={() => updateFilters({ dateRange: 'custom' })}
                        >
                            Personalizado
                        </button>
                    </div>

                    <AdvancedExportButtons
                        data={data}
                        fileName={`desempenho-loja-${store.nome.toLowerCase().replace(/\s+/g, '-')}`}
                        title={`Desempenho da Loja - ${store.nome}`}
                        type="storePerformance"
                        showToast={true}
                        disabled={isLoading}
                        filterParams={filters}
                        showOptions={true}
                    />
                </div>
            </div>

            {/* Custom Date Range (only shown when custom is selected) */}
            {filters.dateRange === 'custom' && (
                <div className="card bg-base-100 shadow-lg mb-6">
                    <div className="card-body p-4">
                        <h2 className="card-title text-sm mb-2">Intervalo Personalizado</h2>
                        <div className="flex flex-col sm:flex-row gap-4">
                            <div className="form-control">
                                <label className="label">
                                    <span className="label-text">Data Inicial</span>
                                </label>
                                <input
                                    type="date"
                                    className="input input-bordered w-full"
                                    value={filters.startDate}
                                    onChange={(e) => updateFilters({ startDate: e.target.value })}
                                />
                            </div>
                            <div className="form-control">
                                <label className="label">
                                    <span className="label-text">Data Final</span>
                                </label>
                                <input
                                    type="date"
                                    className="input input-bordered w-full"
                                    value={filters.endDate}
                                    onChange={(e) => updateFilters({ endDate: e.target.value })}
                                />
                            </div>
                            <div className="form-control flex items-end">
                                <button
                                    className="btn btn-primary"
                                    onClick={() => refetchAllData()}
                                >
                                    Aplicar
                                </button>
                            </div>
                        </div>
                        <div className="form-control mt-2">
                            <label className="label cursor-pointer justify-start gap-2">
                                <input
                                    type="checkbox"
                                    className="checkbox checkbox-sm"
                                    checked={filters.compareWithPrevious}
                                    onChange={(e) => updateFilters({ compareWithPrevious: e.target.checked })}
                                />
                                <span className="label-text">Comparar com período anterior</span>
                            </label>
                        </div>
                    </div>
                </div>
            )}

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <StatCard
                    title="Receita"
                    subtitle={`Receita Total: ${formatCurrency(data.summary.revenue + data.summary.expenses)}`}
                    value={formatCurrency(data.summary.revenue)}
                    icon={<FaMoneyBillWave className="text-blue-500" />}
                    trend={data.summary.revenueTrend}
                    trendLabel={data.summary.revenueTrend > 0 ? "vs período anterior" : "vs período anterior"}
                    color="blue"
                />
                <StatCard
                    title="Despesas"
                    value={formatCurrency(data.summary.expenses)}
                    icon={<GiExpense className="text-red-500" />}
                    trend={data.summary.expenseTrend}
                    trendLabel={data.summary.expenseTrend > 0 ? "vs período anterior" : "vs período anterior"}
                    color="red"
                    invertTrend={true} // For expenses, a negative trend is good
                />
                <StatCard
                    title="Lucro Líquido"
                    value={formatCurrency(data.summary.netProfit)}
                    icon={<FaChartBar className="text-green-500" />}
                    trend={data.summary.profitTrend}
                    trendLabel={data.summary.profitTrend > 0 ? "vs período anterior" : "vs período anterior"}
                    color="green"
                />
                <StatCard
                    title="Ticket Médio"
                    value={formatCurrency(data.summary.averageTicket)}
                    icon={<FaCreditCard className="text-purple-500" />}
                    trend={data.summary.ticketTrend}
                    trendLabel={data.summary.ticketTrend > 0 ? "vs período anterior" : "vs período anterior"}
                    color="purple"
                    subtitle={`${data.summary.transactions} transações`}
                />
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                {/* Monthly Performance Chart */}
                <div className="card bg-base-100 shadow-lg lg:col-span-2">
                    <div className="card-body">
                        <h2 className="card-title text-lg flex items-center gap-2">
                            <FaChartBar className="text-primary" />
                            Desempenho Mensal
                        </h2>
                        <div className="h-80">
                            <BarChart
                                data={monthlyChartData}
                                options={{
                                    responsive: true,
                                    maintainAspectRatio: false,
                                    plugins: {
                                        legend: {
                                            position: 'top',
                                        },
                                        tooltip: {
                                            callbacks: {
                                                label: function (context) {
                                                    return `${context.dataset.label}: ${formatCurrency(context.raw)}`;
                                                }
                                            }
                                        }
                                    },
                                    scales: {
                                        y: {
                                            beginAtZero: true,
                                            ticks: {
                                                callback: function (value) {
                                                    return formatCurrency(value, { compact: true });
                                                }
                                            }
                                        }
                                    }
                                }}
                            />
                        </div>
                    </div>
                </div>

                {/* Payment Methods Chart */}
                <div className="card bg-base-100 shadow-lg">
                    <div className="card-body">
                        <h2 className="card-title text-lg flex items-center gap-2">
                            <FaCreditCard className="text-primary" />
                            Métodos de Pagamento
                        </h2>
                        <div className="h-80">
                            <PieChart
                                data={paymentMethodsPieChartData}
                                options={{
                                    responsive: true,
                                    maintainAspectRatio: false,
                                    plugins: {
                                        legend: {
                                            position: 'bottom',
                                        },
                                        tooltip: {
                                            callbacks: {
                                                label: function (context) {
                                                    const label = context.label || '';
                                                    const value = formatCurrency(context.raw);
                                                    const percentage = data.paymentMethods[context.dataIndex].percentage;
                                                    return `${label}: ${value} (${percentage}%)`;
                                                }
                                            }
                                        }
                                    }
                                }}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Top Employees */}
            <div className="card bg-base-100 shadow-lg mb-6">
                <div className="card-body">
                    <h2 className="card-title text-lg flex items-center gap-2">
                        <FaUsers className="text-primary" />
                        Top Funcionários
                    </h2>
                    <div className="overflow-x-auto">
                        <table className="table table-zebra w-full">
                            <thead>
                                <tr>
                                    <th>Funcionário</th>
                                    <th className="text-right">Vendas</th>
                                    <th className="text-right">Transações</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.topEmployees.map((employee, index) => (
                                    <tr key={employee.id || index}>
                                        <td>{employee.name}</td>
                                        <td className="text-right">{formatCurrency(employee.revenue)}</td>
                                        <td className="text-right">{employee.transactions}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {data.topEmployees.length > 5 && (
                        <div className="card-actions justify-end mt-2">
                            <button className="btn btn-sm btn-ghost">
                                Ver todos <FaChevronRight className="ml-1" />
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Payment Methods Table */}
            <div className="card bg-base-100 shadow-lg mb-6">
                <div className="card-body">
                    <h2 className="card-title text-lg flex items-center gap-2">
                        <FaCreditCard className="text-primary" />
                        Detalhes dos Métodos de Pagamento
                    </h2>
                    <div className="overflow-x-auto">
                        <table className="table table-zebra w-full">
                            <thead>
                                <tr>
                                    <th>Método de Pagamento</th>
                                    <th className="text-right">Valor</th>
                                    <th className="text-right">Percentual</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.paymentMethods.map((method, index) => (
                                    <tr key={method.id || index}>
                                        <td>{method.method}</td>
                                        <td className="text-right">{formatCurrency(method.amount)}</td>
                                        <td className="text-right">{method.percentage}%</td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr>
                                    <th>Total</th>
                                    <th className="text-right">{formatCurrency(data.summary.revenue)}</th>
                                    <th className="text-right">100%</th>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </div>
            </div>

            {/* Daily Transactions Chart */}
            <div className="card bg-base-100 shadow-lg mb-6">
                <div className="card-body">
                    <h2 className="card-title text-lg flex items-center gap-2">
                        <FaCalendarAlt className="text-primary" />
                        Transações Diárias
                    </h2>
                    <div className="h-80">
                        <LineChart
                            data={{
                                labels: ['01/05', '02/05', '03/05', '04/05', '05/05', '06/05', '07/05', '08/05', '09/05', '10/05'],
                                datasets: [
                                    {
                                        label: 'Transações',
                                        data: [42, 38, 45, 50, 55, 48, 52, 60, 58, 65],
                                        borderColor: 'rgb(75, 192, 192)',
                                        backgroundColor: 'rgba(75, 192, 192, 0.5)',
                                        tension: 0.1
                                    }
                                ]
                            }}
                            options={{
                                responsive: true,
                                maintainAspectRatio: false,
                                plugins: {
                                    legend: {
                                        position: 'top',
                                    }
                                },
                                scales: {
                                    y: {
                                        beginAtZero: true
                                    }
                                }
                            }}
                        />
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="text-center text-gray-500 text-sm mt-8">
                <p>Dados atualizados em {new Date().toLocaleString('pt-BR')}</p>
            </div>
        </div>
    );
}

