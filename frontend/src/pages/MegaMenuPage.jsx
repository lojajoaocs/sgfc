import { useNavigate, useLocation } from 'react-router-dom';
import { 
  FaArrowLeft, FaChevronRight, FaHome, FaUsers, FaChartBar, 
  FaCog, FaFile, FaCashRegister, FaTools, FaBuilding, FaUserTie,
  FaBullseye, FaBullhorn, FaMoneyBill, FaReceipt, FaList,
  FaFileInvoice, FaShoppingCart, FaFlag, FaCalculator, FaTags, 
  FaPlus, FaBoxes, FaCoins, FaFileExcel, FaFilePdf, FaTable,
  FaDownload, FaUpload, FaEye, FaPrint, FaSearch, FaFilter
} from 'react-icons/fa';
import { 
  MdPointOfSale, MdCorporateFare, MdCategory, MdPayment,
  MdOutlineStore, MdTrendingUp, MdAnalytics, MdDashboard,
  MdAssessment, MdBarChart, MdPieChart, MdShowChart
} from 'react-icons/md';
import { GiExpense, GiReceiveMoney, GiPayMoney, GiCash } from "react-icons/gi";
import { usePermissions } from '../hooks/usePermissions';
import { useMemo } from 'react';

export default function MegaMenuPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { checkPermission } = usePermissions();
  
  // Get menu item data from navigation state
  const menuItem = location.state;

  // Icon mapping for menu items
  const getMenuIcon = (title) => {
    const iconMap = {
      // Main menus
      'Dashboard': <MdDashboard className="w-6 h-6 text-blue-500" />,
      'Estatísticas': <MdAnalytics className="w-6 h-6 text-purple-500" />,
      'Cadastros': <FaCog className="w-6 h-6 text-orange-500" />,
      'Relatórios': <FaFile className="w-6 h-6 text-red-500" />,
      'Registros de Caixa': <FaCashRegister className="w-6 h-6 text-emerald-500" />,
      'Registros de Despesa': <GiExpense className="w-6 h-6 text-pink-500" />,
      'Capacidades': <FaTools className="w-6 h-6 text-indigo-500" />,
      
      // Usuários submenus
      'All Users': <FaUsers className="w-6 h-6 text-blue-500" />,
      
      // Relatórios submenus  
      'Sales Report': <FaFileExcel className="w-6 h-6 text-green-600" />,
      'Analytics': <MdAnalytics className="w-6 h-6 text-purple-600" />,
      
      // Estatísticas submenus
      'Settings': <FaCog className="w-6 h-6 text-gray-600" />,
      
      // Cadastros submenus (nomes exatos do sidebar)
      'Usuários': <FaUsers className="w-6 h-6 text-blue-500" />,
      'Categoria de despesa': <FaList className="w-6 h-6 text-red-500" />,
      'Categoria de Pagamento': <FaReceipt className="w-6 h-6 text-green-500" />,
      'Campanha': <FaBullhorn className="w-6 h-6 text-orange-500" />,
      'Função': <FaUserTie className="w-6 h-6 text-purple-500" />,
      'Loja': <FaBuilding className="w-6 h-6 text-cyan-500" />,
      'Meta': <FaBullseye className="w-6 h-6 text-pink-500" />,
      'Meta individual': <FaFlag className="w-6 h-6 text-indigo-500" />,
      'Ponto extra': <FaCoins className="w-6 h-6 text-amber-500" />,
      'Tipo de despesa': <FaTags className="w-6 h-6 text-rose-500" />,
      'VCGs': <FaShoppingCart className="w-6 h-6 text-blue-600" />,
      'Permissões': <FaTools className="w-6 h-6 text-emerald-600" />,
      
      // Caixas submenus
      'Caixa': <FaCashRegister className="w-6 h-6 text-teal-500" />,
      'Ponto Extra': <FaPlus className="w-6 h-6 text-green-600" />, // Note: different from 'Ponto extra'
      'VCG': <MdCorporateFare className="w-6 h-6 text-blue-700" />,
      
      // Despesas submenus (nomes exatos)
      'Despesas': <GiExpense className="w-6 h-6 text-red-600" />,
      // Note: 'Ponto Extra' e 'VCG' já definidos acima
      
      // VI submenus
      'Venda Individual': <FaChartBar className="w-6 h-6 text-violet-600" />,
    };
    return iconMap[title] || <FaChevronRight className="w-6 h-6 text-gray-500" />;
  };

  // Check if user has permission to view a menu item
  const hasMenuPermission = useMemo(() => (permissionCode) => {
    // If no permission code is provided, allow access
    if (!permissionCode) return true;
    
    // Check for specific permission
    return checkPermission([permissionCode]);
  }, [checkPermission]);

  if (!menuItem) {
    return (
      <div className="min-h-screen bg-base-100 p-4">
        <div className="text-center mt-20">
          <h1 className="text-2xl font-bold mb-4">Menu não encontrado</h1>
          <button 
            onClick={() => navigate(-1)}
            className="btn btn-primary"
          >
            Voltar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-base-100">
      {/* Header */}
      <div className="bg-base-200 text-white p-4 shadow-lg">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(-1)}
            className="btn btn-ghost btn-sm text-white hover:bg-white hover:text-base-200"
          >
            <FaArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-3">
            <span className="text-2xl">{getMenuIcon(menuItem.title)}</span>
            <h1 className="text-2xl font-bold">{menuItem.title}</h1>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 md:p-8">
        {menuItem.submenu ? (
          /* Submenu Grid */
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 md:gap-6">
            {menuItem.submenu
              .filter(subItem => hasMenuPermission(subItem.permission))
              .map((subItem, index) => (
              <div
                key={index}
                onClick={() => navigate(subItem.path)}
                className="cursor-pointer bg-base-200 rounded-xl shadow-md hover:shadow-xl transition-all duration-300 p-6 border border-gray-300 hover:border-primary hover:scale-105"
              >
                <div className="flex flex-col items-center text-center space-y-3">
                  <div className="w-12 h-12 bg-base-100 rounded-xl flex items-center justify-center">
                    {getMenuIcon(subItem.title)}
                  </div>
                  <div>
                    <h3 className="font-semibold text-white text-sm md:text-base">
                      {subItem.title}
                    </h3>
                    {subItem.description && (
                      <p className="text-xs text-gray-500 mt-1">
                        {subItem.description}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Single Item - Navigate directly */
          <div className="text-center mt-20">
            <div className="bg-base-200 rounded-xl shadow-lg p-8 max-w-md mx-auto border border-gray-300">
              <div className="text-6xl mb-4">
                {getMenuIcon(menuItem.title)}
              </div>
              <h2 className="text-2xl font-bold mb-4 text-white">{menuItem.title}</h2>
              <button 
                onClick={() => navigate(menuItem.path)}
                className="btn btn-primary btn-lg"
              >
                Acessar {menuItem.title}
              </button>
            </div>
          </div>
        )}

        {/* Quick Actions for Mobile */}
        <div className="mt-8 md:hidden">
          <h2 className="text-lg font-semibold mb-4 text-gray-700">Ações Rápidas</h2>
          <div className="grid grid-cols-2 gap-3">
            <button 
              onClick={() => navigate('/home')}
              className="btn btn-outline btn-sm"
            >
              🏠 Início
            </button>
            <button 
              onClick={() => navigate('/admin')}
              className="btn btn-outline btn-sm"
            >
              ⚙️ Admin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
