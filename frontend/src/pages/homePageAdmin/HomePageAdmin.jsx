import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaStore, FaChartBar, FaUsers, FaCalendarAlt, FaFilter,
  FaMoneyBillWave, FaChevronRight, FaChevronDown, FaChevronUp,
  FaRegClock, FaPercentage, FaChartLine, FaBullseye, FaMapMarkerAlt, FaBuilding,
  FaCheckCircle, FaCircle
} from 'react-icons/fa';
import { GiExpense } from "react-icons/gi";
import { useAdminDashboard } from '../../hooks/useAdminDashboard';
import { useLojas } from '../../hooks/useLojas';
import { useExtraPointsPerformance, useExtraPointDetails } from '../../hooks/useExtraPointsPerformance';
import { useCorporateSalesPerformance, useCorporateSaleDetails } from '../../hooks/useCorporateSalesPerformance';
import { formatCurrency } from '../../utils/formattDateCurrency';
import { useHistoricalDataAvailability, useAnnualComparisonData } from '../../hooks/useHistoricalData';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { Chart, registerables } from 'chart.js';
import Loading from '../../components/Loading';
import DashboardCard from '../../components/dashboard/DashboardCard';
import DashboardFilterPanel from '../../components/dashboard/DashboardFilterPanel';
import MetaProgressCard from '../../components/dashboard/MetaProgressCard';
import StorePerformanceCard from '../../components/dashboard/StorePerformanceCard';
import ExtraPointPerformanceCard from '../../components/dashboard/ExtraPointPerformanceCard';
import CorporateSalesPerformanceCard from '../../components/dashboard/CorporateSalesPerformanceCard';

// Register Chart.js components
Chart.register(...registerables);

export default function HomePageAdminClean() {
  const navigate = useNavigate();
  const { lojas } = useLojas();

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
    data: metaAchievementData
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
  
  // State for Recent Activity toggle
  const [isActivityCollapsed, setIsActivityCollapsed] = useState(false);

  // State for Extra Points selection
  const [selectedExtraPointId, setSelectedExtraPointId] = useState(null);
  
  // Check historical data with optimized hook
  const { data: historicalAvailability } = useHistoricalDataAvailability();
  
  const currentYear = new Date().getFullYear();
  const hasDataCurrentMinus2 = historicalAvailability?.find(d => d.year === currentYear - 2)?.hasData || false;
  const hasDataCurrentMinus3 = historicalAvailability?.find(d => d.year === currentYear - 3)?.hasData || false;
  
  // State for selected years in annual comparison
  const [selectedYears, setSelectedYears] = useState([currentYear, currentYear - 1]);
  
  // Get annual comparison data for selected years
  const { data: annualComparisonData } = useAnnualComparisonData(selectedYears);
  
  // Get extra points performance data
  const {
    extraPointsData,
    isLoading: isLoadingExtraPoints,
    error: extraPointsError
  } = useExtraPointsPerformance(filters);

  // Get detailed extra point data if one is selected
  const {
    data: detailedExtraPointData,
    isLoading: isLoadingDetailedExtraPoint
  } = useExtraPointDetails(selectedExtraPointId, filters);

  // State for Corporate Sales selection
  const [selectedCorporateSaleId, setSelectedCorporateSaleId] = useState(null);

  // Get corporate sales performance data
  const {
    corporateSalesData,
    isLoading: isLoadingCorporateSales,
    error: corporateSalesError
  } = useCorporateSalesPerformance(filters);

  // Get detailed corporate sale data if one is selected
  const {
    data: detailedCorporateSaleData,
    isLoading: isLoadingDetailedCorporateSale
  } = useCorporateSaleDetails(selectedCorporateSaleId, filters);

  // Debug logging
  useEffect(() => {
    console.log('Clean Admin Dashboard Data:', {
      dashboardData,
      comprehensiveData,
      chartData,
      metaAchievementData
    });
  }, [dashboardData, comprehensiveData, chartData, metaAchievementData]);

  // Helper function to check if chart has valid data
  const hasValidChartData = (chartData) => {
    return chartData && 
           chartData.datasets && 
           chartData.datasets.length > 0 && 
           chartData.datasets[0].data && 
           chartData.datasets[0].data.length > 0 && 
           chartData.datasets[0].data.some(value => value > 0);
  };

  // Helper function for meta chart - shows even with zero values
  const hasValidMetaChartData = (chartData) => {
    return chartData && 
           chartData.datasets && 
           chartData.datasets.length > 0 && 
           chartData.datasets[0].data && 
           chartData.datasets[0].data.length > 0;
  };

  // Function to toggle year selection for comparison
  const toggleYearSelection = (year) => {
    setSelectedYears(prev => {
      if (prev.includes(year)) {
        // Remove year if already selected (but keep at least current and previous year)
        if (prev.length > 2) {
          return prev.filter(y => y !== year);
        }
        return prev; // Don't allow removing if only 2 years left
      } else {
        // Add year if not selected
        return [...prev, year].sort((a, b) => b - a); // Sort descending (newest first)
      }
    });
  };

  // Function to get chart colors for each year
  const getChartColors = (index) => {
    const colors = [
      { border: 'rgb(53, 162, 235)', background: 'rgba(53, 162, 235, 0.2)', button: 'bg-blue-500' },
      { border: 'rgb(255, 99, 132)', background: 'rgba(255, 99, 132, 0.2)', button: 'bg-red-500' },
      { border: 'rgb(75, 192, 192)', background: 'rgba(75, 192, 192, 0.2)', button: 'bg-teal-500' },
      { border: 'rgb(255, 205, 86)', background: 'rgba(255, 205, 86, 0.2)', button: 'bg-yellow-500' },
    ];
    return colors[index % colors.length];
  };

  // Function to get button color for a specific year
  const getButtonColor = (year) => {
    const yearIndex = selectedYears.indexOf(year);
    if (yearIndex !== -1) {
      return getChartColors(yearIndex).button;
    }
    return '';
  };

  // Handle filter changes
  const handleFilterChange = (newFilters) => {
    updateFilters(newFilters);
    setIsFilterOpen(false);
  };

  // Handle store selection for detailed view
  const handleStoreSelect = (storeId) => {
    setSelectedStoreId(storeId === selectedStoreId ? null : storeId);
  };

  // Handle extra point selection for detailed view
  const handleExtraPointSelect = (extraPointId) => {
    setSelectedExtraPointId(extraPointId === selectedExtraPointId ? null : extraPointId);
  };

  // Handle corporate sale selection for detailed view
  const handleCorporateSaleSelect = (corporateSaleId) => {
    setSelectedCorporateSaleId(corporateSaleId === selectedCorporateSaleId ? null : corporateSaleId);
  };

  // Process summary data directly from comprehensiveData
  const summaryData = useMemo(() => {
    if (!comprehensiveData?.summary) {
      console.log('No comprehensive data available');
      return {
        revenue: 0,
        expenses: 0,
        profit: 0,
        revenueCount: 0,
        expensesCount: 0,
        storeCount: 0,
        userCount: 0,
        metaCount: 0,
        completedMetaCount: 0
      };
    }

    console.log('Processing comprehensive summary:', comprehensiveData.summary);

    return {
      revenue: comprehensiveData.summary.revenueRaw || 0,
      expenses: comprehensiveData.summary.expensesRaw || 0,
      profit: comprehensiveData.summary.profitRaw || 0,
      revenueCount: comprehensiveData.summary.revenueCount || 0,
      expensesCount: comprehensiveData.summary.expensesCount || 0,
      storeCount: comprehensiveData.summary.storeCount || 0,
      userCount: comprehensiveData.summary.userCount || 0,
      metaCount: comprehensiveData.summary.metaCount || 0,
      completedMetaCount: comprehensiveData.summary.completedMetaCount || 0
    };
  }, [comprehensiveData]);

  // Process store performance data
  const storePerformanceData = useMemo(() => {
    if (!comprehensiveData?.stores) {
      console.log('No stores data available');
      return [];
    }

    console.log('Processing stores data:', comprehensiveData.stores);

    return comprehensiveData.stores.map(store => {
      console.log('Processing store for StorePerformanceCard:', store);
      
      // Format data to match StorePerformanceCard expectations
      return {
        id: store.id,
        name: store.name,
        code: store.code,
        city: store.city,
        state: store.state,
        // StorePerformanceCard expects these formats
        revenue: store.revenue?.raw || 0,
        expenses: store.expenses?.raw || 0,
        profit: store.profit?.raw || (store.revenue?.raw || 0) - (store.expenses?.raw || 0),
        profitMargin: store.profitMargin || 0,
        metaCount: store.metaCount || 0,
        completedMetaCount: store.completedMetaCount || 0
      };
    });
  }, [comprehensiveData]);

  // Process meta data - include all lojas even without metas
  const metaData = useMemo(() => {
    // Create cards for all lojas
    const allLojasWithMetas = lojas?.map(loja => {
      // Find meta for this loja
      const metaForLoja = comprehensiveData?.metas?.find(meta => meta.store === loja.nome);
      
      if (metaForLoja) {
        return {
          id: metaForLoja.id,
          name: metaForLoja.name,
          store: metaForLoja.store,
          target: metaForLoja.target?.raw || 0,
          achieved: metaForLoja.achieved?.raw || 0,
          achievementPercentage: metaForLoja.achievementPercentage || 0,
          isCompleted: metaForLoja.isCompleted || false,
          isSuperMeta: metaForLoja.isSuperMeta || false,
          isDesafio: metaForLoja.isDesafio || false,
          hasMeta: true
        };
      } else {
        return {
          id: `no-meta-${loja.id}`,
          name: "Sem meta atribuída",
          store: loja.nome,
          target: 0,
          achieved: 0,
          achievementPercentage: 0,
          isCompleted: false,
          isSuperMeta: false,
          isDesafio: false,
          hasMeta: false
        };
      }
    }) || [];

    return allLojasWithMetas;
  }, [comprehensiveData, lojas]);

  // Process extra points data for display - group by store
  const processedExtraPointsData = useMemo(() => {
    if (!extraPointsData || extraPointsData.length === 0) {
      return [];
    }

    // Return store groups directly - don't flatten
    return extraPointsData.map(storeGroup => ({
      ...storeGroup,
      id: storeGroup.storeId // Use store ID as unique identifier for selection
    }));
  }, [extraPointsData]);

  // Process corporate sales data for display - group by store
  const processedCorporateSalesData = useMemo(() => {
    if (!corporateSalesData || corporateSalesData.length === 0) {
      return [];
    }

    // Return store groups directly - don't flatten
    return corporateSalesData.map(storeGroup => ({
      ...storeGroup,
      id: storeGroup.storeId // Use store ID as unique identifier for selection
    }));
  }, [corporateSalesData]);

  // Loading state
  if (isLoading && !comprehensiveData) {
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

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <DashboardCard
          title="Receita"
          value={formatCurrency(summaryData.revenue)}
          icon={<FaChartLine className="text-green-500" />}
          change={comprehensiveData?.summary?.revenueTrend || 0}
          changeLabel="vs. período anterior"
          subtitle={
            <div>
              <div className="text-sm">{summaryData.revenueCount} registros</div>
              <div className="text-xs opacity-70">
                Receita Total: {formatCurrency(summaryData.revenue + summaryData.expenses)}
              </div>
            </div>
          }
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

        <div className="card overflow-hidden shadow-lg">
          <div className="card-body p-6 text-white bg-gradient-to-br from-blue-500 to-blue-700">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="card-title text-white opacity-90 text-lg font-medium mb-1">Metas</h2>
                <p className="text-2xl font-bold">{summaryData.completedMetaCount}/{summaryData.metaCount}</p>
                
                {/* Improved visualization with icons */}
                <div className="flex items-center gap-4 mt-3 text-sm">
                  <div className="flex items-center">
                    <FaCircle className="mr-1 text-blue-200" />
                    <span className="opacity-90">{summaryData.metaCount} existentes</span>
                  </div>
                  <div className="flex items-center">
                    <FaCheckCircle className="mr-1 text-green-200" />
                    <span className="opacity-90">{summaryData.completedMetaCount} atingidas</span>
                  </div>
                </div>
              </div>
              <div className="p-3 rounded-full bg-white bg-opacity-20">
                <FaBullseye className="text-blue-500" />
              </div>
            </div>
            
            {/* Progress bar and percentage */}
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center text-green-200">
                  <FaChartLine className="mr-1" />
                  <span className="font-medium">
                    {summaryData.metaCount > 0 ? ((summaryData.completedMetaCount / summaryData.metaCount) * 100).toFixed(1) : '0.0'}%
                  </span>
                </div>
                <span className="opacity-80">taxa de conclusão</span>
              </div>
              
              {/* Visual progress bar */}
              <div className="w-full bg-white bg-opacity-20 rounded-full h-2">
                <div 
                  className="bg-green-300 h-2 rounded-full transition-all duration-300"
                  style={{
                    width: `${summaryData.metaCount > 0 ? (summaryData.completedMetaCount / summaryData.metaCount) * 100 : 0}%`
                  }}
                ></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Revenue vs Expenses Chart */}
        <div className="card bg-base-100 shadow-lg">
          <div className="card-body">
            <h2 className="card-title flex justify-between">
              <span>Comparação Anual</span>
              <div className="badge badge-primary">{filters.year}</div>
            </h2>
            {annualComparisonData?.length > 0 ? (
              <div className="h-64">
                <Line
                  data={{
                    labels: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'],
                    datasets: annualComparisonData.map((yearData, index) => {
                      const colors = getChartColors(index);
                      return {
                        label: `${yearData.year}`,
                        data: yearData.monthlyTotals || [],
                        borderColor: colors.border,
                        backgroundColor: colors.background,
                        borderWidth: 2,
                        tension: 0.1
                      };
                    })
                  }}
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
                <p className="text-center text-gray-500">Nenhum dado encontrado</p>
              </div>
            )}
            
            {/* Year comparison controls */}
            <div className="flex items-center justify-between mt-1 pt-1 border-t border-base-200">
              <span className="text-xs text-gray-500">Adicionar na comparação:</span>
              <div className="flex gap-2">
                <div className="tooltip" data-tip={!hasDataCurrentMinus2 ? "Não há registros nesse ano" : ""}>
                  <button 
                    className={`badge text-xs cursor-pointer transition-colors ${
                      !hasDataCurrentMinus2 
                        ? 'badge-outline opacity-50 cursor-not-allowed'
                        : selectedYears.includes(currentYear - 2)
                        ? `text-white ${getButtonColor(currentYear - 2)}`
                        : 'badge-outline hover:badge-secondary'
                    }`}
                    disabled={!hasDataCurrentMinus2}
                    onClick={() => toggleYearSelection(currentYear - 2)}
                  >
                    {currentYear - 2}
                  </button>
                </div>
                <div className="tooltip" data-tip={!hasDataCurrentMinus3 ? "Não há registros nesse ano" : ""}>
                  <button 
                    className={`badge text-xs cursor-pointer transition-colors ${
                      !hasDataCurrentMinus3 
                        ? 'badge-outline opacity-50 cursor-not-allowed'
                        : selectedYears.includes(currentYear - 3)
                        ? `text-white ${getButtonColor(currentYear - 3)}`
                        : 'badge-outline hover:badge-secondary'
                    }`}
                    disabled={!hasDataCurrentMinus3}
                    onClick={() => toggleYearSelection(currentYear - 3)}
                  >
                    {currentYear - 3}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Monthly Comparison Chart */}
        <div className="card bg-base-100 shadow-lg">
          <div className="card-body">
            <h2 className="card-title flex justify-between">
              <span>Comparação Mensal</span>
              <div className="badge badge-secondary">{filters.year}</div>
            </h2>
            {comprehensiveData?.charts?.revenueVsExpenses ? (
              <div className="h-64">
                <Bar
                  data={comprehensiveData.charts.revenueVsExpenses}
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
            {hasValidChartData(comprehensiveData?.charts?.expenseCategories) ? (
              <div className="h-64">
                <Doughnut
                  data={comprehensiveData.charts.expenseCategories}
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
                <div className="text-center text-gray-500">
                  <p>Nenhuma despesa encontrada</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Meta Achievement Chart */}
        <div className="card bg-base-100 shadow-lg">
          <div className="card-body">
            <h2 className="card-title flex justify-between">
              <span>Metas</span>
              <button
                className="btn btn-xs btn-outline"
                onClick={() => navigate('/home/metas')}
              >
                Ver todas
              </button>
            </h2>
            {(() => {
               console.log('DEBUG - Meta Achievement Chart Data:', {
                 exists: !!comprehensiveData?.charts?.metaAchievement,
                 chartData: comprehensiveData?.charts?.metaAchievement,
                 hasValidData: hasValidChartData(comprehensiveData?.charts?.metaAchievement),
                 metaDataLength: metaData?.length,
                 datasetData: comprehensiveData?.charts?.metaAchievement?.datasets?.[0]?.data,
                 hasAnyPositiveValue: comprehensiveData?.charts?.metaAchievement?.datasets?.[0]?.data?.some(value => value > 0)
               });
               return hasValidMetaChartData(comprehensiveData?.charts?.metaAchievement);
             })() ? (
              <div className="h-64">
                <Bar
                  data={comprehensiveData.charts.metaAchievement}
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
                    const value = context.parsed.x;
                      let status = '';
                      if (value >= 169) status = ' (🎯 Desafio)';
                        else if (value >= 130) status = ' (🏆 Super Meta)';
                          else if (value >= 100) status = ' (✅ Meta Atingida)';
                            else if (value >= 80) status = ' (🟡 Próxima)';
                              else if (value > 0) status = ' (🔴 Em Progresso)';
                               else status = ' (⚪ Sem Meta)';
                               
                               label += value.toFixed(1) + '%' + status;
                             }
                             return label;
                           }
                         }
                       }
                     },
                    scales: {
                    x: {
                    min: 0,
                    max: 170,
                    ticks: {
                    stepSize: 20,
                    callback: function (value) {
                      return value + '%';
                      }
                      },
                        grid: {
                        color: function(context) {
                        if (context.tick.value === 100) return 'rgba(34, 197, 94, 0.8)';   // Meta - Green
                        if (context.tick.value === 130) return 'rgba(245, 158, 11, 0.8)';  // Super Meta - Orange  
                        if (context.tick.value === 169) return 'rgba(239, 68, 68, 0.8)';   // Desafio - Red
                        return 'rgba(0, 0, 0, 0.1)';
                        }
                        }
                       }
                     }
                  }}
                />
              </div>
            ) : (
              <div className="flex items-center justify-center h-64">
                <div className="text-center text-gray-500">
                  <p>Nenhuma meta encontrada</p>
                </div>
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
          {isLoading ? (
            <div className="col-span-3 flex justify-center">
              <Loading />
            </div>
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
          {isLoading ? (
            <div className="col-span-3 flex justify-center">
              <Loading />
            </div>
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

      {/* Extra Points Performance Section */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <FaMapMarkerAlt className="text-secondary" />
            Desempenho dos Pontos Extras
          </h2>
          <button
            className="btn btn-sm btn-outline"
            onClick={() => navigate('/home/pontos-extras')}
          >
            Ver todos
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {isLoadingExtraPoints ? (
            <div className="col-span-3 flex justify-center">
              <Loading />
            </div>
          ) : extraPointsError ? (
            <div className="col-span-3 text-center py-8">
              <p className="text-error">Erro ao carregar pontos extras: {extraPointsError}</p>
            </div>
          ) : processedExtraPointsData.length > 0 ? (
            processedExtraPointsData.slice(0, 6).map(storeGroup => (
              <ExtraPointPerformanceCard
                key={storeGroup.id}
                storeGroup={storeGroup}
                isSelected={selectedExtraPointId === storeGroup.id}
                onSelect={() => handleExtraPointSelect(storeGroup.id)}
                isLoading={isLoadingDetailedExtraPoint && selectedExtraPointId === storeGroup.id}
                detailedData={selectedExtraPointId === storeGroup.id ? detailedExtraPointData : null}
              />
            ))
          ) : (
            <div className="col-span-3 text-center py-8">
              <div className="text-center">
                <FaMapMarkerAlt className="mx-auto text-4xl text-gray-300 mb-4" />
                <p className="text-gray-500">Nenhum ponto extra cadastrado</p>
                <p className="text-sm text-gray-400 mt-2">
                  Cadastre pontos extras nas lojas para visualizar o desempenho
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Corporate Sales Performance Section */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <FaBuilding className="text-accent" />
            Desempenho VCG
          </h2>
          <button
            className="btn btn-sm btn-outline"
            onClick={() => navigate('/home/vendas-corporativas')}
          >
            Ver todas
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {isLoadingCorporateSales ? (
            <div className="col-span-3 flex justify-center">
              <Loading />
            </div>
          ) : corporateSalesError ? (
            <div className="col-span-3 text-center py-8">
              <p className="text-error">Erro ao carregar VCGs: {corporateSalesError}</p>
            </div>
          ) : processedCorporateSalesData.length > 0 ? (
            processedCorporateSalesData.slice(0, 6).map(storeGroup => (
              <CorporateSalesPerformanceCard
                key={storeGroup.id}
                storeGroup={storeGroup}
                isSelected={selectedCorporateSaleId === storeGroup.id}
                onSelect={() => handleCorporateSaleSelect(storeGroup.id)}
                isLoading={isLoadingDetailedCorporateSale && selectedCorporateSaleId === storeGroup.id}
                detailedData={selectedCorporateSaleId === storeGroup.id ? detailedCorporateSaleData : null}
              />
            ))
          ) : (
            <div className="col-span-3 text-center py-8">
              <div className="text-center">
                <FaBuilding className="mx-auto text-4xl text-gray-300 mb-4" />
                <p className="text-gray-500">Nenhuma VCG cadastrada</p>
                <p className="text-sm text-gray-400 mt-2">
                  Cadastre VCGs nas lojas para visualizar o desempenho
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity Section */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <div
            className="flex items-center gap-2 cursor-pointer"
            onClick={() => setIsActivityCollapsed(!isActivityCollapsed)}
          >
            <h2 className="text-xl font-bold">Atividade Recente</h2>
            {isActivityCollapsed ? <FaChevronDown /> : <FaChevronUp />}
          </div>
          <button className="btn btn-sm btn-outline">Ver tudo</button>
        </div>

        {!isActivityCollapsed && (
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
        )}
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
    </div>
  );
}
