import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaStore, FaChartBar, FaUsers, FaCalendarAlt, FaFilter,
  FaMoneyBillWave, FaChevronRight, FaChevronDown, FaSearch,
  FaExchangeAlt, FaRegClock, FaPercentage, FaArrowUp, FaArrowDown,
  FaChartLine, FaBullseye
} from 'react-icons/fa';
import { GiExpense } from "react-icons/gi";
import { useAdminDashboard } from '../../hooks/useAdminDashboard';
import { useLojas } from '../../hooks/useLojas';
import { formatCurrency, parseCurrencyValue } from '../../utils/formattDateCurrency';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { Chart, registerables } from 'chart.js';
import Loading from '../../components/Loading';
import DashboardCard from '../../components/dashboard/DashboardCard';
import DashboardFilterPanel from '../../components/dashboard/DashboardFilterPanel';
import MetaProgressCard from '../../components/dashboard/MetaProgressCard';
import StorePerformanceCard from '../../components/dashboard/StorePerformanceCard';

// Register Chart.js components
Chart.register(...registerables);

export default function HomePageAdmin() {
  const navigate = useNavigate();
  const { lojas, isLoading: isLoadingLojas } = useLojas();

  // Get dashboard data using the hook
  const {
    dashboardData,
    comprehensiveData,
    chartData,
    filters,
    isLoading,
    error,
    updateFilters,
    useMetaAchievement,
    useDetailedStorePerformance
  } = useAdminDashboard();

  // Get meta achievement data
  const {
    data: metaAchievementData,
    isLoading: isLoadingMetas
  } = useMetaAchievement();

  // State for selected store (for detailed view)
  const [selectedStoreId, setSelectedStoreId] = useState(null);

  // Get detailed store performance if a store is selected
  const {
    data: detailedStoreData,
    isLoading: isLoadingDetailedStore
  } = useDetailedStorePerformance(selectedStoreId);

  // State for filter panel
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  useEffect(() => {
    if (metaAchievementData) {
      console.log('Meta Achievement Data:', metaAchievementData);
    }
    if (comprehensiveData) {
      console.log('Comprehensive Data:', comprehensiveData);
    }
    if (dashboardData) {
      console.log('Dashboard Data:', dashboardData);
    }
  }, [metaAchievementData, comprehensiveData, dashboardData]);

  useEffect(() => {
    if (chartData) {
      console.log('Chart Data:', chartData);
    }
  }, [chartData]);
  useEffect(() => {
    console.log('Meta Achievement Data:', metaAchievementData);
    console.log('Comprehensive Data:', comprehensiveData);
    console.log('Dashboard Data:', dashboardData);
    console.log('Chart Data:', chartData);
  }, [metaAchievementData, comprehensiveData, dashboardData, chartData]);


  // Handle filter changes
  const handleFilterChange = (newFilters) => {
    updateFilters(newFilters);
    setIsFilterOpen(false);
  };

  // Handle store selection for detailed view
  const handleStoreSelect = (storeId) => {
    setSelectedStoreId(storeId === selectedStoreId ? null : storeId);
  };

  const summaryData = useMemo(() => {
    console.log('Processing comprehensiveData:', comprehensiveData);
    
    if (!comprehensiveData?.summary) {
      console.log('No summary data available in comprehensiveData');
      return {
        revenue: 0,
        expenses: 0,
        revenueCount: 0,
        expensesCount: 0,
        storeCount: 0,
        userCount: 0,
        metaCount: 0,
        completedMetaCount: 0
      };
    }

    console.log('Raw summary data from backend:', comprehensiveData.summary);

    // Use the direct values from the backend (already in proper format)
    const result = {
      revenue: comprehensiveData.summary.revenueRaw || 0,
      expenses: comprehensiveData.summary.expensesRaw || 0,
      revenueCount: comprehensiveData.summary.revenueCount || 0,
      expensesCount: comprehensiveData.summary.expensesCount || 0,
      storeCount: comprehensiveData.summary.storeCount || 0,
      userCount: comprehensiveData.summary.userCount || 0,
      metaCount: comprehensiveData.summary.metaCount || 0,
      completedMetaCount: comprehensiveData.summary.completedMetaCount || 0
    };

    console.log('Processed summary data for cards:', result);
    return result;
  }, [comprehensiveData]);



  // Prepare store performance data
  const storePerformanceData = useMemo(() => {
    if (!comprehensiveData?.stores) return [];

    console.log('Store data from API:', comprehensiveData.stores);

    return comprehensiveData.stores.map(store => {
      // Extract the raw numeric values and convert from cents to base currency
      const revenue = store.revenue?.raw ? store.revenue.raw / 100 : 0;
      const expenses = store.expenses?.raw ? store.expenses.raw / 100 : 0;
      const profit = store.profit?.raw ? store.profit.raw / 100 : 0;
      const profitMargin = store.profitMargin || 0;

      console.log(`Store ${store.name} processed values:`, {
        revenue,
        expenses,
        profit,
        profitMargin
      });

      return {
        id: store.id,
        name: store.name || store.nome,
        // Pass numeric values in base currency (not cents)
        revenue: revenue,
        expenses: expenses,
        profit: profit,
        profitMargin: profitMargin,
        metaCount: store.metaCount || 0,
        completedMetaCount: store.completedMetaCount || 0
      };
    });
  }, [comprehensiveData]);

  // Prepare meta achievement data
  const metaData = useMemo(() => {
    if (!metaAchievementData?.metas) {
      console.log('No metas data available in metaAchievementData');
      return [];
    }

    console.log('Using metas data from metaAchievementData:', metaAchievementData.metas);

    return metaAchievementData.metas.slice(0, 5).map(meta => {
      // Extract target and achieved values, converting from cents to base currency
      const target = meta.target?.raw
        ? meta.target.raw / 100
        : typeof meta.target === 'number'
          ? meta.target / 100
          : 0;

      const achieved = meta.achieved?.raw
        ? meta.achieved.raw / 100
        : typeof meta.achieved === 'number'
          ? meta.achieved / 100
          : 0;

      return {
        id: meta.id,
        name: meta.name,
        store: meta.store,
        target: target,
        achieved: achieved,
        achievementPercentage: meta.achievementPercentage,
        isCompleted: meta.isCompleted,
        isSuperMeta: meta.isSuperMeta,
        isDesafio: meta.isDesafio
      };
    });
  }, [metaAchievementData]);

  // Loading state
  if (isLoading && !dashboardData) {
    return <Loading />;
  }

  // Error state
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-screen">
        <div className="text-error text-xl mb-4">Erro ao carregar dados do dashboard</div>
        <button
          className="btn btn-primary"
          onClick={() => window.location.reload()}
        >
          Tentar novamente
        </button>
      </div>
    );
  }



  return (
    <div className="container mx-auto px-4 py-6 max-w-7xl">
      {/* Header with filters */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-primary">
            Dashboard Administrativo
          </h1>
          <p className="text-gray-600 mt-1">
            {filters.time_range === 'month'
              ? `${new Date(filters.year, filters.month - 1).toLocaleString('pt-BR', { month: 'long', year: 'numeric' })}`
              : filters.time_range === 'year'
                ? `Ano de ${filters.year}`
                : 'Período personalizado'}
          </p>
        </div>

        <button
          className="btn btn-outline mt-2 md:mt-0 flex items-center gap-2"
          onClick={() => setIsFilterOpen(!isFilterOpen)}
        >
          <FaFilter /> Filtros
          {isFilterOpen ? <FaChevronDown /> : <FaChevronRight />}
        </button>
      </div>

      {/* Filter Panel */}
      {isFilterOpen && (
        <DashboardFilterPanel
          filters={filters}
          onApplyFilters={handleFilterChange}
          onCancel={() => setIsFilterOpen(false)}
          stores={lojas}
        />
      )}
      {console.log('Summari data for cards', summaryData)},
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <DashboardCard
          title="Receita Total"
          value={formatCurrency(summaryData.revenue)}
          icon={<FaChartLine className="text-green-500" />}
          change={comprehensiveData?.summary?.revenueTrend || 0}
          changeLabel="vs. período anterior"
          subtitle={`${summaryData.revenueCount} registros`}
          color="bg-gradient-to-br from-green-500 to-green-700"
        />

        <DashboardCard
          title="Despesas Totais"
          value={formatCurrency(summaryData.expenses)}
          icon={<GiExpense className="text-red-500" />}
          change={comprehensiveData?.summary?.expensesTrend || 0}
          changeLabel="vs. período anterior"
          subtitle={`${summaryData.expensesCount} registros`}
          color="bg-gradient-to-br from-red-500 to-red-700"
        />

        <DashboardCard
          title="Metas Atingidas"
          value={`${summaryData.completedMetaCount}/${summaryData.metaCount}`}
          icon={<FaBullseye className="text-blue-500" />}
          change={summaryData.metaCount > 0 ? (summaryData.completedMetaCount / summaryData.metaCount) * 100 : 0}
          changeLabel="taxa de conclusão"
          subtitle={`${summaryData.metaCount} metas no total`}
          color="bg-gradient-to-br from-blue-500 to-blue-700"
          isPercentage={true}
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Revenue vs Expenses Chart */}
        <div className="card bg-base-100 shadow-lg">
          <div className="card-body">
            <h2 className="card-title flex justify-between">
              <span>Receita vs Despesas</span>
              <div className="badge badge-primary">{filters.year}</div>
            </h2>
            {chartData?.revenueVsExpenses ? (
              <div className="h-64">
                <Line
                  data={chartData.revenueVsExpenses}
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
                            let label = context.dataset.label || '';
                            if (label) {
                              label += ': ';
                            }
                            if (context.parsed.y !== null) {
                              label += formatCurrency(context.parsed.y);
                            }
                            return label;
                          }
                        }
                      }
                    },
                    scales: {
                      y: {
                        ticks: {
                          callback: function (value) {
                            return formatCurrency(value);
                          }
                        }
                      }
                    }
                  }}
                />
              </div>
            ) : (
              <div className="flex items-center justify-center h-64">
                <Loading size="md" />
              </div>
            )}
          </div>
        </div>

        {/* Monthly Comparison Chart */}
        <div className="card bg-base-100 shadow-lg">
          <div className="card-body">
            <h2 className="card-title flex justify-between">
              <span>Comparação Mensal</span>
              <div className="badge badge-secondary">{filters.year}</div>
            </h2>
            {chartData?.revenueVsExpenses ? (
              <div className="h-64">
                <Bar
                  data={chartData.revenueVsExpenses}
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
                            let label = context.dataset.label || '';
                            if (label) {
                              label += ': ';
                            }
                            if (context.parsed.y !== null) {
                              label += formatCurrency(context.parsed.y);
                            }
                            return label;
                          }
                        }
                      }
                    },
                    scales: {
                      y: {
                        ticks: {
                          callback: function (value) {
                            return formatCurrency(value);
                          }
                        }
                      }
                    }
                  }}
                />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-64">
                <Loading size="md" />
                <p className="text-sm text-gray-500 mt-2">Carregando dados de comparação mensal...</p>
              </div>
            )}
          </div>
        </div>

        {/* Expense Categories Chart */}
        <div className="card bg-base-100 shadow-lg">
          <div className="card-body">
            <h2 className="card-title">Despesas por Categoria</h2>
            {chartData?.expenseCategories ? (
              <div className="h-64">
                <Doughnut
                  data={chartData.expenseCategories}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        position: 'right',
                      },
                      tooltip: {
                        callbacks: {
                          label: function (context) {
                            let label = context.label || '';
                            if (label) {
                              label += ': ';
                            }
                            if (context.parsed !== null) {
                              label += formatCurrency(context.parsed);
                            }
                            return label;
                          }
                        }
                      }
                    }
                  }}
                />
              </div>
            ) : (
              <div className="flex items-center justify-center h-64">
                <Loading size="md" />
              </div>
            )}
          </div>
        </div>
        {console.log('Chart Data META ATINGIDA:', chartData)}
        {/* Meta Achievement Chart */}
        <div className="card bg-base-100 shadow-lg">
          <div className="card-body">
            <h2 className="card-title flex justify-between">
              <span>Metas Atingidas</span>
              <button
                className="btn btn-xs btn-outline"
                onClick={() => navigate('/home/metas')}
              >
                Ver todas
              </button>
            </h2>
            {chartData?.metaAchievement ? (
              <div className="h-64">
                <Bar
                  data={chartData.metaAchievement}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    indexAxis: 'y',
                    plugins: {
                      legend: {
                        position: 'top',
                      },
                      tooltip: {
                        callbacks: {
                          label: function (context) {
                            let label = context.dataset.label || '';
                            if (label) {
                              label += ': ';
                            }
                            if (context.parsed.x !== null) {
                              label += context.parsed.x.toFixed(1) + '%';
                            }
                            return label;
                          }
                        }
                      }
                    },
                    scales: {
                      x: {
                        min: 0,
                        max: 100,
                        ticks: {
                          callback: function (value) {
                            return value + '%';
                          }
                        }
                      }
                    }
                  }}
                />
              </div>
            ) : (
              <div className="flex items-center justify-center h-64">
                <Loading size="md" />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Store Performance Section */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">Desempenho das Lojas</h2>
          <button
            className="btn btn-sm btn-outline"
            onClick={() => navigate('/home/lojas')}
          >
            Ver todas
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {isLoadingLojas ? (
            <Loading />
          ) : storePerformanceData.length > 0 ? (
            storePerformanceData.slice(0, 6).map(store => (
              <StorePerformanceCard
                key={store.id}
                store={store}
                isSelected={selectedStoreId === store.id}
                onSelect={() => handleStoreSelect(store.id)}
                isLoading={isLoadingDetailedStore && selectedStoreId === store.id}
                detailedData={selectedStoreId === store.id ? detailedStoreData : null}
              />
            ))
          ) : (
            <div className="col-span-3 text-center py-8">
              <p className="text-gray-500">Nenhuma loja encontrada</p>
            </div>
          )}
        </div>
      </div>

      {/* Meta Progress Section */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">Progresso das Metas</h2>
          <button
            className="btn btn-sm btn-outline"
            onClick={() => navigate('/home/metas')}
          >
            Ver todas
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {isLoadingMetas ? (
            <Loading />
          ) : metaData.length > 0 ? (
            metaData.map(meta => (
              <MetaProgressCard
                key={meta.id}
                meta={meta}
                onClick={() => navigate(`/home/metas/${meta.id}`)}
              />
            ))
          ) : (
            <div className="col-span-3 text-center py-8">
              <p className="text-gray-500">Nenhuma meta encontrada</p>
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity Section */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">Atividade Recente</h2>
          <button className="btn btn-sm btn-outline">Ver tudo</button>
        </div>

        <div className="card bg-base-100 shadow-lg">
          <div className="card-body p-0">
            {comprehensiveData?.recentActivity ? (
              comprehensiveData.recentActivity.length > 0 ? (
                comprehensiveData.recentActivity.map((activity, index) => (
                  <div key={index} className="p-4 border-b border-base-200 hover:bg-base-200 transition-colors">
                    <div className="flex items-start">
                      <div className="w-10 h-10 rounded-full bg-base-200 flex items-center justify-center mr-3">
                        {activity.type === 'revenue' && <FaMoneyBillWave className="text-green-500" />}
                        {activity.type === 'expense' && <GiExpense className="text-red-500" />}
                        {activity.type === 'user' && <FaUsers className="text-blue-500" />}
                        {activity.type === 'meta' && <FaPercentage className="text-purple-500" />}
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between items-start">
                          <h3 className="font-medium text-base-content">{activity.title}</h3>
                          <span className="text-xs text-gray-500 flex items-center">
                            <FaRegClock className="mr-1" /> {activity.timeAgo}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 mt-1">
                          {activity.user} • {activity.store}
                        </p>
                        {activity.amount && (
                          <p className={`text-sm font-medium mt-1 ${activity.amount.raw > 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {activity.amount.formatted}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center">
                  <p className="text-gray-500">Nenhuma atividade recente encontrada</p>
                </div>
              )
            ) : (
              <div className="p-8 flex justify-center">
                <Loading size="md" />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions Section */}
      <div className="mb-8">
        <h2 className="text-xl font-bold mb-4">Ações Rápidas</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <button
            className="card bg-base-100 shadow-lg hover:shadow-xl transition-all p-4 flex flex-col items-center justify-center gap-2"
            onClick={() => navigate('/home/registros-caixas')}
          >
            <FaMoneyBillWave className="text-primary text-2xl" />
            <span className="text-sm text-center">Novo Caixa</span>
          </button>

          <button
            className="card bg-base-100 shadow-lg hover:shadow-xl transition-all p-4 flex flex-col items-center justify-center gap-2"
            onClick={() => navigate('/home/registros-despesas')}
          >
            <GiExpense className="text-red-500 text-2xl" />
            <span className="text-sm text-center">Nova Despesa</span>
          </button>

          <button
            className="card bg-base-100 shadow-lg hover:shadow-xl transition-all p-4 flex flex-col items-center justify-center gap-2"
            onClick={() => navigate('/home/users')}
          >
            <FaUsers className="text-blue-500 text-2xl" />
            <span className="text-sm text-center">Usuários</span>
          </button>

          <button
            className="card bg-base-100 shadow-lg hover:shadow-xl transition-all p-4 flex flex-col items-center justify-center gap-2"
            onClick={() => navigate('/reports/sales')}
          >
            <FaChartBar className="text-green-500 text-2xl" />
            <span className="text-sm text-center">Relatórios</span>
          </button>

          <button
            className="card bg-base-100 shadow-lg hover:shadow-xl transition-all p-4 flex flex-col items-center justify-center gap-2"
            onClick={() => navigate('/home/lojas')}
          >
            <FaStore className="text-purple-500 text-2xl" />
            <span className="text-sm text-center">Lojas</span>
          </button>

          <button
            className="card bg-base-100 shadow-lg hover:shadow-xl transition-all p-4 flex flex-col items-center justify-center gap-2"
            onClick={() => navigate('/home/campanhas')}
          >
            <FaCalendarAlt className="text-yellow-500 text-2xl" />
            <span className="text-sm text-center">Campanhas</span>
          </button>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-12 text-center text-gray-500 text-sm">
        <p>© {new Date().getFullYear()} Sistema GFC - Todos os direitos reservados</p>
      </div>
    </div >
  );
}

