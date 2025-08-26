import React, { useState, useMemo } from 'react';
import { FaChartBar, FaUsers, FaStore, FaTrophy, FaFilter } from 'react-icons/fa';
import { usePermissions } from '../../hooks/usePermissions';
import { useLojas } from '../../hooks/useLojas';
import { useHistoricoVendasIndividuais } from '../../hooks/useMetaIndividualVendas';
import useUsuarios from '../../hooks/useUsuarios';
import { useCampanhas } from '../../hooks/useCampanhas';
import { useMetasIndividuais } from '../../hooks/useMetasIndividuais';
import { formatCurrency } from '../../utils/formattDateCurrency';
import Loading from '../../components/Loading';
import { Line, Bar } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend,
} from 'chart.js';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend
);

export default function VendasDashboard() {
    // All hooks first
    const { checkPermission } = usePermissions();
    const { lojas } = useLojas();
    const { campanhas } = useCampanhas();
    const { colaboradores } = useUsuarios();
    const { vendas, isLoading } = useHistoricoVendasIndividuais();
    const { metasIndividuais } = useMetasIndividuais();
    
    // State
    const [selectedLoja, setSelectedLoja] = useState('');
    const [selectedUser, setSelectedUser] = useState('');
    const [selectedCampanha, setSelectedCampanha] = useState('');
    const [timePeriod, setTimePeriod] = useState('currentYear');
    
    // Chart-specific filters (don't affect summary cards)
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
    const [selectedYearDaily, setSelectedYearDaily] = useState(new Date().getFullYear());
    const [compareLojas, setCompareLojas] = useState({});
    const [includeLastYear, setIncludeLastYear] = useState(false);
    const [includeYear1Values, setIncludeYear1Values] = useState(false);
    const [includeYear2Values, setIncludeYear2Values] = useState(false);
    
    // Campaign analysis filter
    const [campaignAnalysisLoja, setCampaignAnalysisLoja] = useState('');
    const [campaignAnalysisCampanha, setCampaignAnalysisCampanha] = useState('');

    // Filtered data
    const filteredData = useMemo(() => {
        if (!vendas) return [];
        
        const now = new Date();
        let startDate, endDate;
        
        switch (timePeriod) {
            case 'currentYear':
                startDate = new Date(now.getFullYear(), 0, 1);
                endDate = new Date(now.getFullYear(), 11, 31);
                break;
            case 'currentMonth':
                startDate = new Date(now.getFullYear(), now.getMonth(), 1);
                endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
                break;
            case 'currentWeek': {
                const dayOfWeek = now.getDay();
                startDate = new Date(now);
                startDate.setDate(now.getDate() - dayOfWeek);
                endDate = new Date(now);
                endDate.setDate(now.getDate() + (6 - dayOfWeek));
                break;
            }
            default:
                return vendas;
        }

        return vendas.filter(venda => {
            const vendaDate = new Date(venda.data_venda);
            const isInDateRange = vendaDate >= startDate && vendaDate <= endDate;
            
            const matchesLoja = !selectedLoja || 
                venda.meta_individual?.meta?.loja_campanha?.loja_id === selectedLoja;
            
            const matchesUser = !selectedUser || 
                venda.meta_individual?.colaborador_id === selectedUser ||
                venda.colaborador_id === selectedUser;
                
            const matchesCampanha = !selectedCampanha ||
                venda.meta_individual?.meta?.loja_campanha?.campanha_id === selectedCampanha;

            return isInDateRange && matchesLoja && matchesUser && matchesCampanha;
        });
    }, [vendas, timePeriod, selectedLoja, selectedUser, selectedCampanha]);

    // Summary stats based ONLY on main filters (not chart-specific filters)
    const summaryStats = useMemo(() => {
        const totalVendas = filteredData.length;
        const totalValor = filteredData.reduce((sum, venda) => {
            const valor = typeof venda.valor === 'string' 
                ? parseFloat(venda.valor.replace(/[^\d,]/g, '').replace(',', '.')) 
                : venda.valor || 0;
            return sum + valor;
        }, 0);

        const uniqueUsers = new Set(filteredData.map(v => v.meta_individual?.colaborador_id || v.colaborador_id)).size;
        const uniqueStores = new Set(filteredData.map(v => v.meta_individual?.meta?.loja_campanha?.loja_id)).size;

        return { totalVendas, totalValor, uniqueUsers, uniqueStores };
    }, [filteredData]);

    // Top performers based ONLY on main filters
    const topPerformers = useMemo(() => {
        const userStats = {};
        
        filteredData.forEach(venda => {
            const userId = venda.meta_individual?.colaborador_id || venda.colaborador_id;
            if (!userId) return;
            
            const valor = typeof venda.valor === 'string' 
                ? parseFloat(venda.valor.replace(/[^\d,]/g, '').replace(',', '.')) 
                : (typeof venda.valor === 'number' ? venda.valor : 0);
                
            if (!userStats[userId]) {
                const user = colaboradores?.find(c => c.id === userId);
                userStats[userId] = {
                    id: userId,
                    name: user?.username || user?.email || 'Usuário Desconhecido',
                    totalValor: 0,
                    count: 0
                };
            }
            
            userStats[userId].totalValor += valor;
            userStats[userId].count += 1;
        });

        return Object.values(userStats)
            .filter(user => user.totalValor > 0)
            .sort((a, b) => b.totalValor - a.totalValor)
            .slice(0, 10);
    }, [filteredData, colaboradores]);

    if (!checkPermission(['ADMIN'])) {
        return (
            <div className="p-4 text-center">
                <h2 className="text-xl font-bold text-error">Acesso Negado</h2>
                <p>Apenas administradores podem acessar este dashboard.</p>
            </div>
        );
    }

    if (isLoading) return <Loading />;

    return (
        <div className="p-4 space-y-4">
            <div className="flex items-center gap-2 mb-4">
                <FaChartBar className="text-primary" size={24} />
                <h1 className="text-2xl font-bold">Dashboard de Vendas</h1>
            </div>

            {/* Filters */}
            <div className="card bg-base-100 shadow-sm">
                <div className="card-body p-3">
                    <h3 className="text-sm font-bold mb-2 flex items-center gap-1">
                        <FaFilter className="text-primary" size={12} />
                        Filtros
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-2">
                        <div className="form-control">
                            <label className="label py-0">
                                <span className="label-text text-xs">Período</span>
                            </label>
                            <select
                                value={timePeriod}
                                onChange={(e) => setTimePeriod(e.target.value)}
                                className="select select-bordered select-xs w-full"
                            >
                                <option value="currentWeek">Semana Atual</option>
                                <option value="currentMonth">Mês Atual</option>
                                <option value="currentYear">Ano Atual</option>
                            </select>
                        </div>

                        <div className="form-control">
                            <label className="label py-0">
                                <span className="label-text text-xs">Loja</span>
                            </label>
                            <select
                                value={selectedLoja}
                                onChange={(e) => {
                                    setSelectedLoja(e.target.value);
                                    setSelectedUser('');
                                }}
                                className="select select-bordered select-xs w-full"
                            >
                                <option value="">Todas as Lojas</option>
                                {lojas?.map(loja => (
                                    <option key={loja.id} value={loja.id}>{loja.nome}</option>
                                ))}
                            </select>
                        </div>

                        <div className="form-control">
                            <label className="label py-0">
                                <span className="label-text text-xs">Usuário</span>
                            </label>
                            <select
                                value={selectedUser}
                                onChange={(e) => setSelectedUser(e.target.value)}
                                className="select select-bordered select-xs w-full"
                            >
                                <option value="">Todos os Usuários</option>
                                {colaboradores?.filter(user => !selectedLoja || 
                                    user.colaboradores?.some(col => col.loja_id === selectedLoja)
                                ).map(user => (
                                    <option key={user.id} value={user.id}>
                                        {user.username || user.email}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="form-control">
                            <label className="label py-0">
                                <span className="label-text text-xs">Campanha</span>
                            </label>
                            <select
                                value={selectedCampanha}
                                onChange={(e) => setSelectedCampanha(e.target.value)}
                                className="select select-bordered select-xs w-full"
                            >
                                <option value="">Todas as Campanhas</option>
                                {campanhas?.filter(campanha => campanha.ativo).map(campanha => (
                                    <option key={campanha.id} value={campanha.id}>{campanha.nome}</option>
                                ))}
                            </select>
                        </div>

                        <div className="form-control">
                            <label className="label py-0">
                                <span className="label-text text-xs">&nbsp;</span>
                            </label>
                            <button
                                onClick={() => {
                                    setSelectedLoja('');
                                    setSelectedUser('');
                                    setSelectedCampanha('');
                                    setTimePeriod('currentYear');
                                    setCompareLojas({});
                                    setIncludeLastYear(false);
                                }}
                                className="btn btn-outline btn-xs"
                            >
                                Limpar
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                <div className="card bg-base-200 shadow-sm">
                    <div className="card-body p-3">
                        <div className="flex items-center gap-2">
                            <FaChartBar className="text-primary" />
                            <h3 className="card-title text-sm">Total de Vendas</h3>
                        </div>
                        <p className="text-2xl font-bold text-primary">{summaryStats.totalVendas}</p>
                        <p className="text-xs opacity-70">
                            {timePeriod === 'currentYear' ? 'Ano atual' :
                             timePeriod === 'currentMonth' ? 'Mês atual' :
                             timePeriod === 'currentWeek' ? 'Semana atual' : 'Período'
                            }
                        </p>
                    </div>
                </div>

                <div className="card bg-base-200 shadow-sm">
                    <div className="card-body p-3">
                        <div className="flex items-center gap-2">
                            <FaChartBar className="text-success" />
                            <h3 className="card-title text-sm">Valor Total</h3>
                        </div>
                        <p className="text-lg font-bold text-success">{formatCurrency(summaryStats.totalValor)}</p>
                        <p className="text-xs opacity-70">
                            Média: R$ {formatCurrency(summaryStats.totalValor / Math.max(1, summaryStats.totalVendas))}
                        </p>
                    </div>
                </div>

                <div className="card bg-base-200 shadow-sm">
                    <div className="card-body p-3">
                        <div className="flex items-center gap-2">
                            <FaUsers className="text-info" />
                            <h3 className="card-title text-sm">Vendedores</h3>
                        </div>
                        <p className="text-2xl font-bold text-info">{summaryStats.uniqueUsers}</p>
                        <p className="text-xs opacity-70">Ativos no período</p>
                    </div>
                </div>

                <div className="card bg-base-200 shadow-sm">
                    <div className="card-body p-3">
                        <div className="flex items-center gap-2">
                            <FaStore className="text-secondary" />
                            <h3 className="card-title text-sm">Lojas</h3>
                        </div>
                        <p className="text-2xl font-bold text-secondary">{summaryStats.uniqueStores}</p>
                        <p className="text-xs opacity-70">Com vendas</p>
                    </div>
                </div>
            </div>

            {/* Top Performers - Right after summary cards */}
            <div className="card bg-base-100 shadow-sm">
                <div className="card-body p-3">
                    <h3 className="text-sm font-bold mb-2 flex items-center gap-1">
                        <FaTrophy className="text-warning" size={14} />
                        Top Vendedores ({timePeriod === 'currentYear' ? 'Ano' : timePeriod === 'currentMonth' ? 'Mês' : 'Semana'})
                    </h3>
                    
                    <div className="overflow-x-auto">
                        <table className="table table-xs">
                            <thead>
                                <tr>
                                    <th className="text-xs">Pos</th>
                                    <th className="text-xs">Vendedor</th>
                                    <th className="text-xs">Vendas</th>
                                    <th className="text-xs">Valor Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {topPerformers.map((performer, index) => (
                                    <tr key={performer.id} className="hover">
                                        <td className="py-1">
                                            <span className={`badge badge-xs ${
                                                index === 0 ? 'badge-warning' :
                                                index === 1 ? 'badge-info' :
                                                index === 2 ? 'badge-success' :
                                                'badge-ghost'
                                            }`}>
                                                #{index + 1}
                                            </span>
                                        </td>
                                        <td className="py-1 text-xs font-medium">{performer.name}</td>
                                        <td className="py-1 text-xs">{performer.count}</td>
                                        <td className="py-1 text-xs font-bold">R$ {formatCurrency(performer.totalValor)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
                {/* Daily Values Chart */}
                <div className="card bg-base-100 shadow-lg">
                    <div className="card-body">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="card-title">Valores por Dia</h2>
                            <div className="flex gap-2">
                                <select
                                    value={selectedMonth}
                                    onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                                    className="select select-bordered select-xs"
                                >
                                    <option value={0}>Janeiro</option>
                                    <option value={1}>Fevereiro</option>
                                    <option value={2}>Março</option>
                                    <option value={3}>Abril</option>
                                    <option value={4}>Maio</option>
                                    <option value={5}>Junho</option>
                                    <option value={6}>Julho</option>
                                    <option value={7}>Agosto</option>
                                    <option value={8}>Setembro</option>
                                    <option value={9}>Outubro</option>
                                    <option value={10}>Novembro</option>
                                    <option value={11}>Dezembro</option>
                                </select>
                                
                                <div className="flex gap-1">
                                    <span 
                                        className={`badge badge-xs cursor-pointer ${selectedYearDaily === new Date().getFullYear() ? 'bg-blue-100 text-blue-700 border-blue-300' : 'badge-outline'}`}
                                        onClick={() => setSelectedYearDaily(new Date().getFullYear())}
                                    >
                                        {new Date().getFullYear()}
                                    </span>
                                    {vendas?.some(v => new Date(v.data_venda).getFullYear() === (new Date().getFullYear() - 1)) && (
                                        <span 
                                            className={`badge badge-xs cursor-pointer ${selectedYearDaily === (new Date().getFullYear() - 1) ? 'bg-green-100 text-green-700 border-green-300' : 'badge-outline'}`}
                                            onClick={() => setSelectedYearDaily(new Date().getFullYear() - 1)}
                                        >
                                            {new Date().getFullYear() - 1}
                                        </span>
                                    )}
                                    {vendas?.some(v => new Date(v.data_venda).getFullYear() === (new Date().getFullYear() - 2)) && (
                                        <span 
                                            className={`badge badge-xs cursor-pointer ${selectedYearDaily === (new Date().getFullYear() - 2) ? 'bg-purple-100 text-purple-700 border-purple-300' : 'badge-outline'}`}
                                            onClick={() => setSelectedYearDaily(new Date().getFullYear() - 2)}
                                        >
                                            {new Date().getFullYear() - 2}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                        
                        <div className="h-64">
                            <Line
                                data={{
                                    labels: Array.from({ length: new Date(new Date().getFullYear(), selectedMonth + 1, 0).getDate() }, (_, i) => i + 1),
                                    datasets: [...new Set(filteredData.filter(v => {
                                        const vDate = new Date(v.data_venda);
                                        return vDate.getMonth() === selectedMonth && vDate.getFullYear() === selectedYearDaily;
                                    }).map(v => v.meta_individual?.colaborador_id || v.colaborador_id))].filter(Boolean).map((userId, index) => {
                                        const user = colaboradores?.find(c => c.id === userId);
                                        const colors = [
                                            'rgba(255, 99, 132, 0.8)', 'rgba(54, 162, 235, 0.8)', 'rgba(255, 205, 86, 0.8)',
                                            'rgba(75, 192, 192, 0.8)', 'rgba(153, 102, 255, 0.8)', 'rgba(255, 159, 64, 0.8)'
                                        ];
                                        
                                        const userValuesByDay = {};
                                        filteredData.filter(v => {
                                            const vDate = new Date(v.data_venda);
                                            return vDate.getMonth() === selectedMonth && 
                                                   vDate.getFullYear() === selectedYearDaily &&
                                                   (v.meta_individual?.colaborador_id || v.colaborador_id) === userId;
                                        }).forEach(v => {
                                            const day = new Date(v.data_venda).getDate();
                                            const valor = typeof v.valor === 'string' 
                                                ? parseFloat(v.valor.replace(/[^\d,]/g, '').replace(',', '.')) 
                                                : (typeof v.valor === 'number' ? v.valor : 0);
                                            userValuesByDay[day] = (userValuesByDay[day] || 0) + valor;
                                        });

                                        return {
                                            label: user?.username || user?.email || 'Usuário',
                                            data: Array.from({ length: new Date(new Date().getFullYear(), selectedMonth + 1, 0).getDate() }, (_, i) => 
                                                userValuesByDay[i + 1] || 0
                                            ),
                                            borderColor: colors[index % colors.length],
                                            backgroundColor: colors[index % colors.length].replace('0.8', '0.2'),
                                            tension: 0.1
                                        };
                                    })
                                }}
                                options={{
                                    responsive: true,
                                    maintainAspectRatio: false
                                }}
                            />
                        </div>
                    </div>
                </div>

                {/* Values by Store */}
                <div className="card bg-base-100 shadow-lg">
                    <div className="card-body">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="card-title">Valores por Loja</h2>
                            <div className="flex gap-1">
                                <span 
                                    className={`badge badge-xs cursor-pointer ${!includeYear1Values && !includeYear2Values ? 'bg-teal-100 text-teal-700 border-teal-300' : 'badge-outline'}`}
                                    onClick={() => {
                                        setIncludeYear1Values(false);
                                        setIncludeYear2Values(false);
                                    }}
                                >
                                    {new Date().getFullYear()}
                                </span>
                                {vendas?.some(v => new Date(v.data_venda).getFullYear() === (new Date().getFullYear() - 1)) && (
                                    <span 
                                        className={`badge badge-xs cursor-pointer ${includeYear1Values ? 'bg-orange-100 text-orange-700 border-orange-300' : 'badge-outline'}`}
                                        onClick={() => setIncludeYear1Values(!includeYear1Values)}
                                    >
                                        {new Date().getFullYear() - 1}
                                    </span>
                                )}
                                {vendas?.some(v => new Date(v.data_venda).getFullYear() === (new Date().getFullYear() - 2)) && (
                                    <span 
                                        className={`badge badge-xs cursor-pointer ${includeYear2Values ? 'bg-purple-100 text-purple-700 border-purple-300' : 'badge-outline'}`}
                                        onClick={() => setIncludeYear2Values(!includeYear2Values)}
                                    >
                                        {new Date().getFullYear() - 2}
                                    </span>
                                )}
                            </div>
                        </div>
                        
                        <div className="h-64">
                            <Bar
                                data={{
                                    labels: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'],
                                    datasets: [
                                        // Current year - each store with different color
                                        ...lojas?.map((loja, index) => {
                                            const colors = [
                                                'rgba(75, 192, 192, 0.6)', 'rgba(255, 99, 132, 0.6)', 'rgba(54, 162, 235, 0.6)',
                                                'rgba(255, 205, 86, 0.6)', 'rgba(153, 102, 255, 0.6)', 'rgba(255, 159, 64, 0.6)'
                                            ];
                                            const borderColors = [
                                                'rgba(75, 192, 192, 1)', 'rgba(255, 99, 132, 1)', 'rgba(54, 162, 235, 1)',
                                                'rgba(255, 205, 86, 1)', 'rgba(153, 102, 255, 1)', 'rgba(255, 159, 64, 1)'
                                            ];
                                            
                                            return {
                                                label: `${loja.nome} (${new Date().getFullYear()})`,
                                                data: Array(12).fill(0).map((_, month) => {
                                                    return vendas?.filter(v => {
                                                        const vDate = new Date(v.data_venda);
                                                        if (vDate.getFullYear() !== new Date().getFullYear() || vDate.getMonth() !== month) {
                                                            return false;
                                                        }
                                                        
                                                        // Check if it's a sale with meta_individual
                                                        if (v.meta_individual?.meta?.loja_campanha?.loja_id === loja.id) {
                                                            return true;
                                                        }
                                                        
                                                        // Check if it's an orphan sale (no meta_individual but has colaborador)
                                                        if (!v.meta_individual && v.colaborador_id) {
                                                            const colaborador = colaboradores?.find(c => c.id === v.colaborador_id);
                                                            return colaborador?.colaboradores?.some(col => col.loja_id === loja.id);
                                                        }
                                                        
                                                        return false;
                                                    }).reduce((sum, v) => {
                                                        const valor = typeof v.valor === 'string' 
                                                            ? parseFloat(v.valor.replace(/[^\d,]/g, '').replace(',', '.')) 
                                                            : (typeof v.valor === 'number' ? v.valor : 0);
                                                        return sum + valor;
                                                    }, 0) || 0;
                                                }),
                                                backgroundColor: colors[index % colors.length],
                                                borderColor: borderColors[index % borderColors.length]
                                            };
                                        }) || [],
                                        
                                        // Year -1 if enabled - same colors but with opacity
                                        ...(includeYear1Values ? lojas?.map((loja, index) => {
                                        const colors = [
                                            'rgba(75, 192, 192, 0.3)', 'rgba(255, 99, 132, 0.3)', 'rgba(54, 162, 235, 0.3)',
                                        'rgba(255, 205, 86, 0.3)', 'rgba(153, 102, 255, 0.3)', 'rgba(255, 159, 64, 0.3)'
                                        ];
                                        const borderColors = [
                                        'rgba(75, 192, 192, 0.7)', 'rgba(255, 99, 132, 0.7)', 'rgba(54, 162, 235, 0.7)',
                                        'rgba(255, 205, 86, 0.7)', 'rgba(153, 102, 255, 0.7)', 'rgba(255, 159, 64, 0.7)'
                                        ];
                                        
                                        return {
                                        label: `${loja.nome} (${new Date().getFullYear() - 1})`,
                                        data: Array(12).fill(0).map((_, month) => {
                                            return vendas?.filter(v => {
                                                const vDate = new Date(v.data_venda);
                                                if (vDate.getFullYear() !== (new Date().getFullYear() - 1) || vDate.getMonth() !== month) {
                                                    return false;
                                                }
                                                
                                                // Check if it's a sale with meta_individual
                                                if (v.meta_individual?.meta?.loja_campanha?.loja_id === loja.id) {
                                                    return true;
                                                }
                                                
                                                // Check if it's an orphan sale (no meta_individual but has colaborador)
                                                if (!v.meta_individual && v.colaborador_id) {
                                                    const colaborador = colaboradores?.find(c => c.id === v.colaborador_id);
                                                    return colaborador?.colaboradores?.some(col => col.loja_id === loja.id);
                                                }
                                                
                                                return false;
                                    }).reduce((sum, v) => {
                                        const valor = typeof v.valor === 'string' 
                                            ? parseFloat(v.valor.replace(/[^\d,]/g, '').replace(',', '.')) 
                                            : (typeof v.valor === 'number' ? v.valor : 0);
                                        return sum + valor;
                                    }, 0) || 0;
                                }),
                                backgroundColor: colors[index % colors.length],
                                borderColor: borderColors[index % borderColors.length]
                            };
                        }) || [] : []),
                                        
                                        // Year -2 if enabled - same colors but more transparent
                                        ...(includeYear2Values ? lojas?.map((loja, index) => {
                                        const colors = [
                                            'rgba(75, 192, 192, 0.2)', 'rgba(255, 99, 132, 0.2)', 'rgba(54, 162, 235, 0.2)',
                                        'rgba(255, 205, 86, 0.2)', 'rgba(153, 102, 255, 0.2)', 'rgba(255, 159, 64, 0.2)'
                                        ];
                                        const borderColors = [
                                        'rgba(75, 192, 192, 0.5)', 'rgba(255, 99, 132, 0.5)', 'rgba(54, 162, 235, 0.5)',
                                        'rgba(255, 205, 86, 0.5)', 'rgba(153, 102, 255, 0.5)', 'rgba(255, 159, 64, 0.5)'
                                        ];
                                        
                                        return {
                                        label: `${loja.nome} (${new Date().getFullYear() - 2})`,
                                        data: Array(12).fill(0).map((_, month) => {
                                            return vendas?.filter(v => {
                                                const vDate = new Date(v.data_venda);
                                                if (vDate.getFullYear() !== (new Date().getFullYear() - 2) || vDate.getMonth() !== month) {
                                                    return false;
                                                }
                                                
                                                // Check if it's a sale with meta_individual
                                                if (v.meta_individual?.meta?.loja_campanha?.loja_id === loja.id) {
                                                    return true;
                                                }
                                                
                                                // Check if it's an orphan sale (no meta_individual but has colaborador)
                                                if (!v.meta_individual && v.colaborador_id) {
                                                    const colaborador = colaboradores?.find(c => c.id === v.colaborador_id);
                                                    return colaborador?.colaboradores?.some(col => col.loja_id === loja.id);
                                                }
                                                
                                                return false;
                                    }).reduce((sum, v) => {
                                        const valor = typeof v.valor === 'string' 
                                            ? parseFloat(v.valor.replace(/[^\d,]/g, '').replace(',', '.')) 
                                            : (typeof v.valor === 'number' ? v.valor : 0);
                                        return sum + valor;
                                    }, 0) || 0;
                                }),
                                backgroundColor: colors[index % colors.length],
                                borderColor: borderColors[index % borderColors.length]
                            };
                        }) || [] : [])
                    ]
                                }}
                                options={{
                                    responsive: true,
                                    maintainAspectRatio: false
                                }}
                            />
                        </div>
                    </div>
                </div>
            </div>



            {/* Store Comparison */}
            <div className="card bg-base-100 shadow-lg">
                <div className="card-body">
                    <h2 className="card-title mb-4">Comparação de Valores entre Lojas</h2>
                    
                    <div className="mb-4">
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 mb-2">
                            {lojas?.map(loja => (
                                <label key={loja.id} className="label cursor-pointer justify-start gap-2">
                                    <input
                                        type="checkbox"
                                        checked={!!compareLojas[loja.id]}
                                        onChange={(e) => setCompareLojas(prev => ({
                                            ...prev,
                                            [loja.id]: e.target.checked ? loja.nome : false
                                        }))}
                                        className="checkbox checkbox-xs"
                                    />
                                    <span className="text-xs">{loja.nome}</span>
                                </label>
                            ))}
                        </div>
                        
                        <div className="flex gap-1">
                            <span 
                                className={`badge badge-xs cursor-pointer ${!includeLastYear ? 'bg-teal-100 text-teal-700 border-teal-300' : 'badge-outline'}`}
                                onClick={() => setIncludeLastYear(false)}
                            >
                                {new Date().getFullYear()}
                            </span>
                            {vendas?.some(v => new Date(v.data_venda).getFullYear() === (new Date().getFullYear() - 1)) && (
                                <span 
                                    className={`badge badge-xs cursor-pointer ${includeLastYear ? 'bg-orange-100 text-orange-700 border-orange-300' : 'badge-outline'}`}
                                    onClick={() => setIncludeLastYear(true)}
                                >
                                    {new Date().getFullYear() - 1}
                                </span>
                            )}
                        </div>
                    </div>

                    {Object.values(compareLojas).some(Boolean) ? (
                        <div className="h-64">
                            <Line
                                data={{
                                    labels: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'],
                                    datasets: [
                                        ...Object.entries(compareLojas).filter(([isSelected]) => isSelected).map(([lojaId, lojaNome], index) => {
                                            const colors = [
                                                'rgba(255, 99, 132, 0.8)', 'rgba(54, 162, 235, 0.8)', 'rgba(255, 205, 86, 0.8)',
                                                'rgba(75, 192, 192, 0.8)', 'rgba(153, 102, 255, 0.8)', 'rgba(255, 159, 64, 0.8)'
                                            ];
                                            
                                            return {
                                                label: `${lojaNome} (${new Date().getFullYear()})`,
                                                data: Array(12).fill(0).map((_, month) => {
                                                    return vendas?.filter(v => {
                                                        const vDate = new Date(v.data_venda);
                                                        if (vDate.getFullYear() !== new Date().getFullYear() || vDate.getMonth() !== month) {
                                                            return false;
                                                        }
                                                        
                                                        // Check if it's a sale with meta_individual
                                                        if (v.meta_individual?.meta?.loja_campanha?.loja_id === lojaId) {
                                                            return true;
                                                        }
                                                        
                                                        // Check if it's an orphan sale (no meta_individual but has colaborador)
                                                        if (!v.meta_individual && v.colaborador_id) {
                                                            const colaborador = colaboradores?.find(c => c.id === v.colaborador_id);
                                                            return colaborador?.colaboradores?.some(col => col.loja_id === lojaId);
                                                        }
                                                        
                                                        return false;
                                                    }).reduce((sum, v) => {
                                                        const valor = typeof v.valor === 'string' 
                                                            ? parseFloat(v.valor.replace(/[^\d,]/g, '').replace(',', '.')) 
                                                            : (typeof v.valor === 'number' ? v.valor : 0);
                                                        return sum + valor;
                                                    }, 0) || 0;
                                                }),
                                                borderColor: colors[index % colors.length],
                                                backgroundColor: colors[index % colors.length].replace('0.8', '0.2'),
                                                tension: 0.1
                                            };
                                        }),
                                        ...(includeLastYear ? Object.entries(compareLojas).filter(([isSelected]) => isSelected).map(([lojaId, lojaNome], index) => {
                                            const colors = [
                                                'rgba(255, 99, 132, 0.4)', 'rgba(54, 162, 235, 0.4)', 'rgba(255, 205, 86, 0.4)',
                                                'rgba(75, 192, 192, 0.4)', 'rgba(153, 102, 255, 0.4)', 'rgba(255, 159, 64, 0.4)'
                                            ];
                                            
                                            return {
                                                label: `${lojaNome} (${new Date().getFullYear() - 1})`,
                                                data: Array(12).fill(0).map((_, month) => {
                                                    return vendas?.filter(v => {
                                                    const vDate = new Date(v.data_venda);
                                                    if (vDate.getFullYear() !== (new Date().getFullYear() - 1) || vDate.getMonth() !== month) {
                                                    return false;
                                                    }
                                                        
                                                    // Check if it's a sale with meta_individual
                                                    if (v.meta_individual?.meta?.loja_campanha?.loja_id === lojaId) {
                                                    return true;
                                                    }
                                                        
                                                         // Check if it's an orphan sale (no meta_individual but has colaborador)
                                                         if (!v.meta_individual && v.colaborador_id) {
                                                             const colaborador = colaboradores?.find(c => c.id === v.colaborador_id);
                                                             return colaborador?.colaboradores?.some(col => col.loja_id === lojaId);
                                                         }
                                                         
                                                         return false;
                                                     }).reduce((sum, v) => {
                                                         const valor = typeof v.valor === 'string' 
                                                             ? parseFloat(v.valor.replace(/[^\d,]/g, '').replace(',', '.')) 
                                                             : (typeof v.valor === 'number' ? v.valor : 0);
                                                         return sum + valor;
                                                     }, 0) || 0;
                                                }),
                                                borderColor: colors[index % colors.length],
                                                backgroundColor: colors[index % colors.length].replace('0.4', '0.1'),
                                                tension: 0.1,
                                                borderDash: [5, 5]
                                            };
                                        }) : [])
                                    ]
                                }}
                                options={{
                                    responsive: true,
                                    maintainAspectRatio: false
                                }}
                            />
                        </div>
                    ) : (
                        <div className="flex items-center justify-center h-64">
                            <div className="text-center text-gray-500">
                                <p>Selecione lojas para comparar</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Campaign Analysis Card - Mobile First */}
            <div className="card bg-base-100 shadow-lg">
                <div className="card-body">
                    <h2 className="card-title mb-4">Análise por Campanha</h2>
                    
                    {/* Filters */}
                    <div className="flex flex-wrap gap-2 mb-4">
                        <div className="form-control min-w-0 w-40">
                            <label className="label py-0">
                                <span className="label-text text-xs">Loja</span>
                            </label>
                            <select
                                value={campaignAnalysisLoja}
                                onChange={(e) => {
                                    setCampaignAnalysisLoja(e.target.value);
                                    setCampaignAnalysisCampanha('');
                                }}
                                className="select select-bordered select-xs"
                            >
                                <option value="">Selecionar loja</option>
                                {lojas?.map(loja => (
                                    <option key={loja.id} value={loja.id}>{loja.nome}</option>
                                ))}
                            </select>
                        </div>

                        <div className="form-control min-w-0 w-40">
                            <label className="label py-0">
                                <span className="label-text text-xs">Campanha</span>
                            </label>
                            <select
                                value={campaignAnalysisCampanha}
                                onChange={(e) => setCampaignAnalysisCampanha(e.target.value)}
                                className="select select-bordered select-xs"
                                disabled={!campaignAnalysisLoja}
                            >
                                <option value="">Selecionar campanha</option>
                                {campanhas?.filter(c => c.ativo).map(campanha => (
                                    <option key={campanha.id} value={campanha.id}>{campanha.nome}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Campaign Analysis Results */}
                    {campaignAnalysisLoja && campaignAnalysisCampanha && (() => {
                        const selectedCampanhaData = campanhas?.find(c => c.id === campaignAnalysisCampanha);
                        if (!selectedCampanhaData) return null;

                        // Get campaign date range
                        const campaignStart = new Date(selectedCampanhaData.data_inicial);
                        const campaignEnd = new Date(selectedCampanhaData.data_final);

                        // Get colaboradores with meta individual for this campaign
                        const colaboradoresWithMeta = metasIndividuais?.filter(mi => 
                            mi.meta?.loja_campanha?.campanha_id === campaignAnalysisCampanha &&
                            mi.meta?.loja_campanha?.loja_id === campaignAnalysisLoja
                        ).map(mi => mi.colaborador_id) || [];
                        
                        console.log('DEBUG Campaign Analysis:', {
                            campaignAnalysisCampanha,
                            campaignAnalysisLoja,
                            totalMetasIndividuais: metasIndividuais?.length,
                            colaboradoresWithMeta,
                            metasForCampaign: metasIndividuais?.filter(mi => 
                                mi.meta?.loja_campanha?.campanha_id === campaignAnalysisCampanha &&
                                mi.meta?.loja_campanha?.loja_id === campaignAnalysisLoja
                            ),
                            allMetasStructure: metasIndividuais?.map(mi => ({
                                id: mi.id,
                                colaborador_id: mi.colaborador_id,
                                meta_id: mi.meta_id,
                                metaStructure: mi.meta ? {
                                    id: mi.meta.id,
                                    nome: mi.meta.nome,
                                    loja_campanha_id: mi.meta.loja_campanha_id,
                                    loja_campanha: mi.meta.loja_campanha
                                } : null
                            }))
                        });

                        // Get all colaboradores for selected store (includes those with and without meta)
                        const storeColaboradores = colaboradores?.filter(user => 
                            user.colaboradores?.some(col => col.loja_id === campaignAnalysisLoja) ||
                            colaboradoresWithMeta.includes(user.id)
                        ) || [];

                        // Analyze each colaborador
                        const colaboradorAnalysis = storeColaboradores.map(colaborador => {
                            // Find vendas within campaign period
                            const campaignVendas = vendas?.filter(v => {
                                const vendaDate = new Date(v.data_venda);
                                const userId = v.meta_individual?.colaborador_id || v.colaborador_id;
                                
                                // Check if sale belongs to this colaborador and is in campaign period
                                if (userId !== colaborador.id || vendaDate < campaignStart || vendaDate > campaignEnd) {
                                    return false;
                                }
                                
                                // Check if it's a sale with meta_individual for this loja
                                if (v.meta_individual?.meta?.loja_campanha?.loja_id === campaignAnalysisLoja) {
                                    return true;
                                }
                                
                                // Check if it's an orphan sale for this loja (through colaborador)
                                if (!v.meta_individual && v.colaborador_id) {
                                    const colaboradorData = colaboradores?.find(c => c.id === v.colaborador_id);
                                    return colaboradorData?.colaboradores?.some(col => col.loja_id === campaignAnalysisLoja);
                                }
                                
                                return false;
                            }) || [];

                            // Separate linked and unlinked sales
                            const linkedSales = campaignVendas.filter(v => v.meta_individual?.meta?.loja_campanha?.campanha_id === campaignAnalysisCampanha);
                            const unlinkedSales = campaignVendas.filter(v => 
                                v.meta_individual?.meta?.loja_campanha?.campanha_id !== campaignAnalysisCampanha || 
                                !v.meta_individual // Include orphan sales
                            );

                            const totalLinkedValue = linkedSales.reduce((sum, v) => {
                                const valor = typeof v.valor === 'string' 
                                    ? parseFloat(v.valor.replace(/[^\d,]/g, '').replace(',', '.')) 
                                    : (typeof v.valor === 'number' ? v.valor : 0);
                                return sum + valor;
                            }, 0);

                            const totalUnlinkedValue = unlinkedSales.reduce((sum, v) => {
                                const valor = typeof v.valor === 'string' 
                                    ? parseFloat(v.valor.replace(/[^\d,]/g, '').replace(',', '.')) 
                                    : (typeof v.valor === 'number' ? v.valor : 0);
                                return sum + valor;
                            }, 0);

                            // Find meta individual directly from the sales data
                            let metaIndividual = null;
                            
                            // Look for meta individual ID from linked sales in this campaign
                            const linkedSaleWithMeta = linkedSales.find(v => v.meta_individual_id);
                            if (linkedSaleWithMeta) {
                                metaIndividual = metasIndividuais?.find(mi => mi.id === linkedSaleWithMeta.meta_individual_id);
                            }
                            
                            // Fallback: search by colaborador and campaign/loja match
                            if (!metaIndividual) {
                                metaIndividual = metasIndividuais?.find(mi => 
                                    mi.colaborador_id === colaborador.id &&
                                    mi.meta?.loja_campanha?.campanha_id === campaignAnalysisCampanha &&
                                    mi.meta?.loja_campanha?.loja_id === campaignAnalysisLoja
                                );
                            }
                            
                            // Debug logging
                            if (colaborador.username && colaborador.username.includes('debug')) {
                                console.log('DEBUG - Colaborador:', colaborador.username, {
                                    metaIndividual,
                                    campaignAnalysisCampanha,
                                    campaignAnalysisLoja,
                                    metasIndividuais: metasIndividuais?.length
                                });
                            }
                            
                            const metaValue = metaIndividual ? (
                                typeof metaIndividual.valor_meta === 'string' 
                                    ? parseFloat(metaIndividual.valor_meta.replace(/\./g, '').replace(',', '.')) || 0
                                    : (typeof metaIndividual.valor_meta === 'number' ? metaIndividual.valor_meta : parseFloat(metaIndividual.valor_meta) || 0)
                            ) : 0;
                            
                            const achievement = metaValue > 0 ? (totalLinkedValue / metaValue) * 100 : 0;
                            
                            // Calculate challenge and super meta thresholds
                            const superMetaPercentual = metaIndividual?.super_meta_percentual || 30; // Super meta: % above meta
                            const desafioPercentual = metaIndividual?.desafio_percentual || 30; // Desafio: % above super meta
                            
                            const superMetaThreshold = metaValue * (1 + superMetaPercentual / 100);
                            const desafioThreshold = superMetaThreshold * (1 + desafioPercentual / 100);
                            
                            // Determine meta status based on thresholds
                            let metaStatus = 'none';
                            let metaStatusColor = 'text-gray-500';
                            let metaBadgeColor = 'badge-ghost';
                            
                            if (metaValue > 0) {
                                if (totalLinkedValue >= desafioThreshold) {
                                    metaStatus = '🎯 Desafio';
                                    metaStatusColor = 'text-orange-600';
                                    metaBadgeColor = 'bg-orange-100 text-orange-700 border-orange-300';
                                } else if (totalLinkedValue >= superMetaThreshold) {
                                    metaStatus = '🏆 Super Meta';
                                    metaStatusColor = 'text-purple-600';
                                    metaBadgeColor = 'bg-purple-100 text-purple-700 border-purple-300';
                                } else if (achievement >= 100) {
                                    metaStatus = '✅ Meta Atingida';
                                    metaStatusColor = 'text-success';
                                    metaBadgeColor = 'bg-green-100 text-green-700 border-green-300';
                                } else if (achievement >= 80) {
                                    metaStatus = '🟡 Próxima';
                                    metaStatusColor = 'text-warning';
                                    metaBadgeColor = 'bg-yellow-100 text-yellow-700 border-yellow-300';
                                } else {
                                    metaStatus = '🔴 Em Progresso';
                                    metaStatusColor = 'text-error';
                                    metaBadgeColor = 'bg-red-100 text-red-700 border-red-300';
                                }
                            }

                            return {
                                colaborador,
                                linkedSales: linkedSales.length,
                                unlinkedSales: unlinkedSales.length,
                                totalLinkedValue,
                                totalUnlinkedValue,
                                metaValue,
                                achievement,
                                hasActivity: campaignVendas.length > 0,
                                hasMeta: metaValue > 0,
                                metaIndividual,
                                metaStatus,
                                metaStatusColor,
                                metaBadgeColor,
                                desafioPercentual,
                                superMetaPercentual,
                                desafioThreshold,
                                superMetaThreshold
                            };
                        });

                        return (
                            <div className="space-y-2">
                                <h4 className="text-xs font-medium mb-2">
                                    Colaboradores - {selectedCampanhaData.nome}
                                </h4>
                                
                                <div className="space-y-2">
                                    {colaboradorAnalysis.filter(analysis => analysis.hasMeta || analysis.hasActivity).map(analysis => (
                                        <div key={analysis.colaborador.id} className="bg-base-200 p-2 rounded border border-base-300">
                                            <div className="flex flex-col gap-1">
                                                {/* Header with user info and status */}
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-1">
                                                        <FaUsers className="text-primary" size={10} />
                                                        <span className="text-xs font-medium truncate">
                                                            {analysis.colaborador.username || analysis.colaborador.email}
                                                        </span>
                                                    </div>
                                                    {analysis.hasMeta && (
                                                        <span className={`badge badge-xs ${analysis.metaBadgeColor}`}>
                                                            {analysis.metaStatus}
                                                        </span>
                                                    )}
                                                </div>
                                                
                                                {analysis.unlinkedSales > 0 && (
                                                    <div className="text-xs text-warning flex items-center gap-1">
                                                        <span>⚠️ {analysis.unlinkedSales} não vinculadas</span>
                                                    </div>
                                                )}
                                                
                                                {/* Values in compact format */}
                                                <div className="text-xs space-y-0.5">
                                                    <div className="flex justify-between">
                                                        <span className="text-amber-50">Vinculado:</span>
                                                        <span className="font-bold text-success">R$ {formatCurrency(analysis.totalLinkedValue)}</span>
                                                    </div>
                                                    {analysis.totalUnlinkedValue > 0 && (
                                                        <div className="flex justify-between">
                                                            <span className="text-amber-50">Não vinculado:</span>
                                                            <span className="font-bold text-warning">R$ {formatCurrency(analysis.totalUnlinkedValue)}</span>
                                                        </div>
                                                    )}
                                                </div>
                                                
                                                {/* Meta info - compact */}
                                                {analysis.metaValue > 0 ? (
                                                    <div className="bg-base-100 p-1.5 rounded border text-xs">
                                                        <div className="flex justify-between mb-1">
                                                            <span className="text-gray-50">Meta:</span>
                                                            <span className="font-bold text-info">R$ {formatCurrency(analysis.metaValue)}</span>
                                                        </div>
                                                        <div className="flex justify-between items-center mb-1">
                                                            <span className="text-gray-50">Progresso:</span>
                                                            <span className={`font-bold ${analysis.metaStatusColor}`}>
                                                                {analysis.achievement.toFixed(1)}%
                                                            </span>
                                                        </div>
                                                        <progress 
                                                            className={`progress progress-xs w-full ${
                                                                analysis.totalLinkedValue >= analysis.superMetaThreshold ? 'progress-accent' : 
                                                                analysis.totalLinkedValue >= analysis.desafioThreshold ? 'progress-warning' : 
                                                                analysis.achievement >= 100 ? 'progress-success' : 'progress-error'
                                                            }`}
                                                            value={Math.min(200, (analysis.totalLinkedValue / analysis.metaValue) * 100)} 
                                                            max="200"
                                                        ></progress>
                                                        <div className="flex justify-between mt-0.5 text-xs opacity-70">
                                                            <span>Super: R$ {formatCurrency(analysis.superMetaThreshold)}</span>
                                                            <span>Desafio: R$ {formatCurrency(analysis.desafioThreshold)}</span>
                                                        </div>
                                                    </div>
                                                ) : analysis.hasActivity ? (
                                                    <div className="bg-base-100 p-1.5 rounded border border-dashed text-xs text-gray-400">
                                                        <span>Sem meta individual</span>
                                                    </div>
                                                ) : null}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })()}
                </div>
            </div>
        </div>
    );
}
