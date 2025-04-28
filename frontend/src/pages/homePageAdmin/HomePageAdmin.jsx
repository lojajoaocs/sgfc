import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaChartBar, FaStore, FaUsers, FaMoneyBillWave, FaShoppingCart,
  FaArrowUp, FaArrowDown, FaCalendarAlt, FaFilter, FaDownload
} from 'react-icons/fa';
import { GiExpense } from 'react-icons/gi';
import { useAdminDashboard } from '../../hooks/useAdminDashboard';
import { useLojas } from '../../hooks/useLojas';
import { formatCurrency } from '../../utils/formattDateCurrency';
import LineChart from '../../components/charts/LineChart';
import BarChart from '../../components/charts/BarChart';
import PieChart from '../../components/charts/PieChart';
import StatCard from '../../components/charts/StatCard';

export default function HomePageAdmin() {
  const navigate = useNavigate();
  const { lojas } = useLojas();

  // State for filters
  const [selectedTimeRange, setSelectedTimeRange] = useState('month');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedLoja, setSelectedLoja] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Get dashboard data using the hook
  const {
    dashboardData,
    updateFilters,
    isLoading,
    revenueVsExpensesChartData = { labels: [], datasets: [] },
  yearlyComparisonChartData = { labels: [], datasets: [] },
  monthlyComparisonChartData = { labels: [], datasets: [] },
  expenseCategoriesChartData = { labels: [], datasets: [] }
  } = useAdminDashboard();

  // Update filters when form values change
  useEffect(() => {
    updateFilters({
      time_range: selectedTimeRange,
      year: selectedYear,
      month: selectedMonth,
      loja_id: selectedLoja || null,
      start_date: startDate || null,
      end_date: endDate || null
    });
  }, [selectedTimeRange, selectedYear, selectedMonth, selectedLoja, startDate, endDate, updateFilters]);

  // Get summary data
  const summary = dashboardData?.summary || {};

  // Handle export data
  const handleExportData = (format) => {
    // Implementation for exporting data
    console.log(`Exporting data in ${format} format`);
  };

  return (
    <div className="container mx-auto px-4 py-6 max-w-7xl">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-bold text-primary">
          Dashboard Administrativo
        </h1>
        <p className="text-gray-600 mt-1">
          Visão geral do desempenho financeiro e operacional
        </p>
      </div>

      {/* Filters Section */}
      <div className="card bg-base-100 shadow-lg mb-8">
        <div className="card-body p-4">
          <h2 className="card-title text-lg flex items-center gap-2 mb-4">
            <FaFilter className="text-primary" />
            Filtros
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {/* Time Range Filter */}
            <div className="form-control">
              <label className="label">
                <span className="label-text">Período</span>
              </label>
              <select
                className="select select-bordered w-full"
                value={selectedTimeRange}
                onChange={(e) => setSelectedTimeRange(e.target.value)}
              >
                <option value="month">Mensal</option>
                <option value="year">Anual</option>
                <option value="custom">Personalizado</option>
              </select>
            </div>

            {/* Year Filter */}
            <div className="form-control">
              <label className="label">
                <span className="label-text">Ano</span>
              </label>
              <select
                className="select select-bordered w-full"
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
              >
                {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>

            {/* Month Filter - Only show if time range is month */}
            {selectedTimeRange === 'month' && (
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Mês</span>
                </label>
                <select
                  className="select select-bordered w-full"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                >
                  <option value="1">Janeiro</option>
                  <option value="2">Fevereiro</option>
                  <option value="3">Março</option>
                  <option value="4">Abril</option>
                  <option value="5">Maio</option>
                  <option value="6">Junho</option>
                  <option value="7">Julho</option>
                  <option value="8">Agosto</option>
                  <option value="9">Setembro</option>
                  <option value="10">Outubro</option>
                  <option value="11">Novembro</option>
                  <option value="12">Dezembro</option>
                </select>
              </div>
            )}

            {/* Custom Date Range - Only show if time range is custom */}
            {selectedTimeRange === 'custom' && (
              <>
                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Data Inicial</span>
                  </label>
                  <input
                    type="date"
                    className="input input-bordered w-full"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Data Final</span>
                  </label>
                  <input
                    type="date"
                    className="input input-bordered w-full"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </>
            )}

            {/* Store Filter */}
            <div className="form-control">
              <label className="label">
                <span className="label-text">Loja</span>
              </label>
              <select
                className="select select-bordered w-full"
                value={selectedLoja}
                onChange={(e) => setSelectedLoja(e.target.value)}
              >
                <option value="">Todas as lojas</option>
                {lojas?.map(loja => (
                  <option key={loja.id} value={loja.id}>{loja.nome}</option>
                ))}
              </select>
            </div>

            {/* Export Button */}
            <div className="form-control mt-auto">
              <div className="dropdown dropdown-top dropdown-end">
                <label tabIndex={0} className="btn btn-outline btn-primary w-full">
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
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="Receita Total"
          value={formatCurrency(summary.totalRevenue || 0)}
          icon={<FaMoneyBillWave size={24} />}
          previousValue={summary.comparisonPeriod?.totalRevenue || 0}
          percentChange={summary.revenueTrend}
          isLoading={isLoading}
          valueColor="text-primary"
          iconColor="text-primary"
          description="Total de receitas no período selecionado"
        />

        <StatCard
          title="Despesas Totais"
          value={formatCurrency(summary.totalExpenses || 0)}
          icon={<GiExpense size={24} />}
          previousValue={summary.comparisonPeriod?.totalExpenses || 0}
          percentChange={summary.expenseTrend}
          isLoading={isLoading}
          isPositiveGood={false}
          valueColor="text-error"
          iconColor="text-error"
          description="Total de despesas no período selecionado"
        />

        <StatCard
          title="Lucro Líquido"
          value={formatCurrency(summary.netProfit || 0)}
          icon={<FaChartBar size={24} />}
          previousValue={summary.comparisonPeriod?.netProfit || 0}
          percentChange={
            summary.comparisonPeriod?.netProfit
              ? ((summary.netProfit - summary.comparisonPeriod.netProfit) / Math.abs(summary.comparisonPeriod.netProfit)) * 100
              : undefined
          }
          isLoading={isLoading}
          valueColor="text-success"
          iconColor="text-success"
          description="Receita total menos despesas totais"
        />

        <StatCard
          title="Ticket Médio"
          value={formatCurrency(summary.averageTicket || 0)}
          icon={<FaShoppingCart size={24} />}
          previousValue={summary.comparisonPeriod?.averageTicket || 0}
          percentChange={
            summary.comparisonPeriod?.averageTicket
              ? ((summary.averageTicket - summary.comparisonPeriod.averageTicket) / Math.abs(summary.comparisonPeriod.averageTicket)) * 100
              : undefined
          }
          isLoading={isLoading}
          valueColor="text-secondary"
          iconColor="text-secondary"
          description="Valor médio por transação"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <LineChart
          title="Receita vs Despesas (Mensal)"
          icon={<FaChartBar className="text-primary" />}
          data={revenueVsExpensesChartData}
          isLoading={isLoading}
          description="Comparação mensal entre receitas e despesas"
          height="350px"
          onExport={() => handleExportData('chart-revenue-expenses')}
        />

        <BarChart
          title="Comparação Anual"
          icon={<FaCalendarAlt className="text-secondary" />}
          data={yearlyComparisonChartData}
          isLoading={isLoading}
          description="Comparação de desempenho entre anos"
          height="350px"
          onExport={() => handleExportData('chart-yearly')}
        />
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <LineChart
          title="Tendência de Receita"
          icon={<FaArrowUp className="text-success" />}
          data={monthlyComparisonChartData}
          isLoading={isLoading}
          description="Comparação da receita com o ano anterior"
          height="350px"
          onExport={() => handleExportData('chart-revenue-trend')}
        />

        <PieChart
          title="Despesas por Categoria"
          icon={<GiExpense className="text-error" />}
          data={expenseCategoriesChartData}
          isLoading={isLoading}
          description="Distribuição de despesas por categoria"
          height="350px"
          onExport={() => handleExportData('chart-expenses-category')}
        />
      </div>

      {/* Store Performance Section */}
      <div className="card bg-base-100 shadow-lg mb-8">
        <div className="card-body">
          <h2 className="card-title text-lg flex items-center gap-2 mb-4">
            <FaStore className="text-primary" />
            Desempenho por Loja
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
                    <th>Loja</th>
                    <th>Receita</th>
                    <th>Despesas</th>
                    <th>Lucro Líquido</th>
                    <th>Margem</th>
                    <th>Transações</th>
                    <th>Ticket Médio</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboardData?.revenueByStore?.map((store) => (
                    <tr key={store.store_id} className="hover cursor-pointer" onClick={() => navigate(`/store-details/${store.store_id}`)}>
                      <td>{store.store_name}</td>
                      <td>{formatCurrency(store.revenue)}</td>
                      <td>{formatCurrency(store.expenses)}</td>
                      <td className={store.net_profit >= 0 ? 'text-success' : 'text-error'}>
                        {formatCurrency(store.net_profit)}
                      </td>
                      <td>
                        {store.revenue > 0
                          ? `${((store.net_profit / store.revenue) * 100).toFixed(1)}%`
                          : 'N/A'}
                      </td>
                      <td>{store.transaction_count}</td>
                      <td>{formatCurrency(store.average_ticket)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Top Performers Section */}
      <div className="card bg-base-100 shadow-lg mb-8">
        <div className="card-body">
          <h2 className="card-title text-lg flex items-center gap-2 mb-4">
            <FaUsers className="text-primary" />
            Top Vendedores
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
                    <th>Vendedor</th>
                    <th>Loja</th>
                    <th>Vendas</th>
                    <th>Meta</th>
                    <th>% Atingido</th>
                    <th>Transações</th>
                    <th>Ticket Médio</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboardData?.topPerformers?.map((user) => (
                    <tr key={user.user_id} className="hover cursor-pointer" onClick={() => navigate(`/user-details/${user.user_id}`)}>
                      <td className="flex items-center gap-2">
                        <div className="avatar">
                          <div className="w-8 h-8 rounded-full">
                            <img src={user.profile_img || 'https://via.placeholder.com/40'} alt={user.username} />
                          </div>
                        </div>
                        <div>
                          <div className="font-bold">{user.username}</div>
                          <div className="text-sm opacity-50">{user.email}</div>
                        </div>
                      </td>
                      <td>{user.stores?.[0]?.store_name || 'N/A'}</td>
                      <td>{formatCurrency(user.revenue)}</td>
                      <td>
                        {user.meta_achievement?.[0]?.valor_meta
                          ? formatCurrency(user.meta_achievement[0].valor_meta)
                          : 'Sem meta'}
                      </td>
                      <td>
                        {user.meta_achievement?.[0]?.percent_achieved
                          ? (
                            <div className="flex items-center gap-1">
                              <progress
                                className={`progress w-12 h-2 ${user.meta_achievement[0].is_super_meta
                                    ? 'progress-success'
                                    : user.meta_achievement[0].is_achieved
                                      ? 'progress-primary'
                                      : 'progress-error'
                                  }`}
                                value={Math.min(user.meta_achievement[0].percent_achieved, 150)}
                                max="150"
                              ></progress>
                              <span>{user.meta_achievement[0].percent_achieved.toFixed(1)}%</span>
                            </div>
                          )
                          : 'N/A'}
                      </td>
                      <td>{user.transaction_count}</td>
                      <td>{formatCurrency(user.average_ticket)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Meta Achievement Section */}
      <div className="card bg-base-100 shadow-lg mb-8">
        <div className="card-body">
          <h2 className="card-title text-lg flex items-center gap-2 mb-4">
            <FaChartBar className="text-primary" />
            Atingimento de Metas
          </h2>

          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <span className="loading loading-spinner loading-lg"></span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="stat bg-base-200 rounded-lg p-4">
                <div className="stat-title">Usuários com Meta</div>
                <div className="stat-value">{dashboardData?.metaStatistics?.users_with_meta || 0}</div>
                <div className="stat-desc">
                  De {dashboardData?.metaStatistics?.total_users || 0} usuários
                </div>
              </div>

              <div className="stat bg-base-200 rounded-lg p-4">
                <div className="stat-title">Atingiram a Meta</div>
                <div className="stat-value text-primary">
                  {dashboardData?.metaStatistics?.users_achieved_meta || 0}
                </div>
                <div className="stat-desc">
                  {dashboardData?.metaStatistics?.users_with_meta
                    ? `${((dashboardData.metaStatistics.users_achieved_meta / dashboardData.metaStatistics.users_with_meta) * 100).toFixed(1)}%`
                    : '0%'} do total
                </div>
              </div>

              <div className="stat bg-base-200 rounded-lg p-4">
                <div className="stat-title">Atingiram Super Meta</div>
                <div className="stat-value text-success">
                  {dashboardData?.metaStatistics?.users_achieved_super_meta || 0}
                </div>
                <div className="stat-desc">
                  {dashboardData?.metaStatistics?.users_with_meta
                    ? `${((dashboardData.metaStatistics.users_achieved_super_meta / dashboardData.metaStatistics.users_with_meta) * 100).toFixed(1)}%`
                    : '0%'} do total
                </div>
              </div>

              <div className="stat bg-base-200 rounded-lg p-4">
                <div className="stat-title">Média de Atingimento</div>
                <div className="stat-value">
                  {dashboardData?.metaStatistics?.average_achievement_percentage
                    ? `${dashboardData.metaStatistics.average_achievement_percentage.toFixed(1)}%`
                    : '0%'}
                </div>
                <div className="stat-desc">
                  Entre todos os usuários com meta
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="mt-12 text-center text-gray-500 text-sm">
        <p>© {new Date().getFullYear()} Sistema GFC - Dashboard Administrativo</p>
      </div>
    </div>
  );
}



