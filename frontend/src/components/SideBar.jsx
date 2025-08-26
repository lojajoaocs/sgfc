import { useNavigate } from 'react-router-dom';
import {
  FaBars, FaSignOutAlt, FaHome, FaTools, FaUsers, FaChartBar,
  FaCog, FaChevronDown, FaChevronRight, FaFile, FaRegUser, FaSignInAlt, FaFileAlt,
  FaCashRegister, FaBookmark, FaRobot
} from 'react-icons/fa';
import { GiExpense } from "react-icons/gi";

import { useEffect, useState, useMemo } from 'react';
import PropTypes from 'prop-types';
import avatar from '../assets/avatar.jpg';
import CurrentUserModal from './modal/CurrentUserModal.jsx';
import useUsuarios from '../hooks/useUsuarios.js';
import { usePermissions } from '../hooks/usePermissions.js';

export default function Sidebar({ children, user }) {

  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(window.innerWidth >= 768);
  const [expandedMenus, setExpandedMenus] = useState({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [userDetails, setUserDetails] = useState(user);
  const [profileImagePublicId, setProfileImagePublicId] = useState(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  // Get the useProfileImageUrl function from useUsuarios
  const { useProfileImageUrl } = useUsuarios();

  // Use the function to get the profile image URL
  const { data: profileImageUrl } = useProfileImageUrl(profileImagePublicId);

  // Use state to store the profile image URL
  const [userImgSrc, setUserImgSrc] = useState(avatar);

  // Get the checkPermission function from usePermissions
  const { checkPermission } = usePermissions();

  // Check if user has admin or view-all-menu permissions
  const hasFullMenuAccess = useMemo(() =>
    checkPermission(['ADMIN', 'VIEW-ALL-MENU']),
    [checkPermission]
  );

  // Check if user has permission to view a menu item
  const hasMenuPermission = useMemo(() => (permissionCode) => {
    // If user has full menu access (ADMIN or VIEW-ALL-MENU), always return true
    if (hasFullMenuAccess) return true;

    // If no permission code is provided, allow access
    if (!permissionCode) return true;

    // Check for specific permission
    return checkPermission([permissionCode]);
  }, [checkPermission, hasFullMenuAccess]);

  // Update userDetails when user prop changes
  useEffect(() => {
    setUserDetails(user);
  }, [user]);

  useEffect(() => {
    if (user?.profile_img) {
      // If it's a full URL
      if (user.profile_img.includes('http')) {
        setUserImgSrc(user.profile_img);
      } else {
        // It's a Cloudinary public ID - set it to fetch via the hook
        setProfileImagePublicId(user.profile_img);
      }
    } else {
      setUserImgSrc(avatar);
    }
  }, [user]);

  useEffect(() => {
    if (profileImageUrl) {
      setUserImgSrc(profileImageUrl);
    }
  }, [profileImageUrl]);

  // Listen for window resize to update mobile state
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      // Auto-close sidebar on mobile, auto-open on desktop
      setIsOpen(!mobile);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Update when profileImageUrl changes
  useEffect(() => {
    // Function to handle the user profile update event
    const handleUserProfileUpdate = (event) => {
      const updatedUserData = event.detail;

      // Only update if this is the current user
      if (updatedUserData && user && updatedUserData.id === user.id) {
        // Update userDetails with the new data
        setUserDetails(updatedUserData);

        // Update the profile image if it changed
        if (updatedUserData.profile_img !== user.profile_img) {
          // If it's a full URL
          if (updatedUserData.profile_img && updatedUserData.profile_img.includes('http')) {
            setUserImgSrc(updatedUserData.profile_img);
          }
          // If it's a Cloudinary public ID
          else if (updatedUserData.profile_img) {
            setProfileImagePublicId(updatedUserData.profile_img);
          }
          // If profile image was removed
          else {
            setUserImgSrc(avatar);
            setProfileImagePublicId(null);
          }
        }

        console.log("Sidebar updated from event:", updatedUserData);
      }
    };

    // Add event listener
    document.addEventListener('user-profile-updated', handleUserProfileUpdate);

    // Clean up the event listener when component unmounts
    return () => {
      document.removeEventListener('user-profile-updated', handleUserProfileUpdate);
    };
  }, [user]);

  const openModal = () => {
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
  };

  // Update the handleSave function to properly update the profile image
  const handleSave = (data) => {
    // Update userDetails with the new data
    setUserDetails(data);
    console.log("Updated User Sidebar:", data);

    // Update the profile image if it changed
    if (data.profile_img !== user?.profile_img) {
      // If it's a full URL
      if (data.profile_img && data.profile_img.includes('http')) {
        setUserImgSrc(data.profile_img);
      }
      // If it's a Cloudinary public ID
      else if (data.profile_img) {
        setProfileImagePublicId(data.profile_img);
      }
      // If profile image was removed
      else {
        setUserImgSrc(avatar);
        setProfileImagePublicId(null);
      }
    }

    console.log("Updated User Details:", data);
  };

  const menuItems = [
    {
      title: 'Dashboard',
      icon: <FaHome className="w-5 h-5" />,
      path: checkPermission('ADMIN') ? '/admin' : '/home/dashboard',
      permission: 'VIEW-MENU-DASHBOARD'
    },
    {
      title: 'Usuários',
      icon: <FaUsers className="w-5 h-5" />,
      permission: 'VIEW-MENU-USERS',
      submenu: [
        {
          title: 'All Users',
          path: '/home/users',
          permission: 'VIEW-MENU-USERS-ALL'
        },
      ]
    },
    {
      title: 'Relatórios',
      icon: <FaFile className="w-5 h-5" />,
      permission: 'VIEW-MENU-REPORTS',
      submenu: [
        {
          title: 'Sales Report',
          path: '',
          permission: 'VIEW-MENU-REPORTS-SALES'
        },
        /*{
          title: 'Analytics',
          path: '',
          permission: 'VIEW-MENU-REPORTS-ANALYTICS'
        }*/
      ]
    },
    /*{
      title: 'Estatísticas',
      icon: <FaChartBar className="w-5 h-5" />,
      path: '/statistics',
      permission: 'VIEW-MENU-STATISTICS'
    },
    /*{
      title: 'Settings',
      icon: <FaTools className="w-5 h-5" />,
      path: '/settings',
      permission: 'VIEW-MENU-SETTINGS'
    },*/
    {
      title: 'Cadastros',
      icon: <FaFileAlt className="w-5 h-5" />,
      permission: 'VIEW-MENU-CADASTROS',
      submenu: [
        {
          title: 'Usuários',
          path: '/home/users',
          permission: 'VIEW-MENU-CADASTROS-USUARIOS'
        },
        {
          title: 'Categoria de despesa',
          path: '/home/categorias-despesas/',
          permission: 'VIEW-MENU-CADASTROS-CATEGORIAS-DESPESAS'
        },
        {
          title: 'Categoria de Pagamento',
          path: '/home/categorias-pagamentos/',
          permission: 'VIEW-MENU-CADASTROS-CATEGORIAS-PAGAMENTOS'
        },
        {
          title: 'Campanha',
          path: '/home/campanhas',
          permission: 'VIEW-MENU-CADASTROS-CAMPANHAS'
        },
        {
          title: 'Função',
          path: '/home/funcoes',
          permission: 'VIEW-MENU-CADASTROS-FUNCOES'
        },
        {
          title: 'Loja',
          path: '/home/lojas',
          permission: 'VIEW-MENU-CADASTROS-LOJAS'
        },
        {
          title: 'Meta',
          path: '/home/metas',
          permission: 'VIEW-MENU-CADASTROS-METAS'
        },
        {
          title: 'Meta individual',
          path: '/home/metas-individuais',
          permission: 'VIEW-MENU-CADASTROS-METAS-INDIVIDUAIS'
        },
        {
          title: 'Ponto extra',
          path: '/home/pontos-extras',
          permission: 'VIEW-MENU-CADASTROS-PONTOS-EXTRAS'
        },
        {
          title: 'Tipo de despesa',
          path: '/home/tipos-despesas/',
          permission: 'VIEW-MENU-CADASTROS-TIPOS-DESPESAS'
        },
        {
          title: 'VCGs',
          path: '/home/vendas-corporativas/',
          permission: 'VIEW-MENU-CADASTROS-VENDAS-CORPORATIVAS'
        },
        {
          title: 'Permissões',
          path: '/home/capacidades',
          permission: 'VIEW-MENU-CADASTROS-PERMISSOES'
        }
      ]
    },
    {
      title: 'Caixas',
      icon: <FaCashRegister className="w-5 h-5" />,
      permission: 'VIEW-MENU-CAIXAS',
      submenu: [
        {
          title: 'Caixa',
          path: '/home/registros-caixas',
          permission: 'VIEW-MENU-CAIXAS-REGISTROS'
        },
        {
          title: 'Ponto Extra',
          path: '/home/registros-caixas-pe',
          permission: 'VIEW-MENU-CAIXAS-PONTOS-EXTRAS'
        },
        {
          title: 'VCG',
          path: '/home/registros-caixas-vcg',
          permission: 'VIEW-MENU-CAIXAS-VCG'
        },
      ]
    },
    {
      title: 'Sistema',
      icon: <FaRobot className="w-5 h-5" />,
      permission: 'GERENCIAR_SISTEMA',
      submenu: [
        {
          title: 'Caixa',
          path: '/home/registros-caixas-sistema',
          permission: 'GERENCIAR_SISTEMA'
        },
        {
          title: 'Ponto Extra',
          path: '/home/registros-caixas-pe-sistema',
          permission: 'GERENCIAR_SISTEMA'
        },
        {
          title: 'VCG',
          path: '/home/registros-caixas-vcg-sistema',
          permission: 'GERENCIAR_SISTEMA'
        },
      ]
    },
    {
      title: 'Despesas',
      icon: <GiExpense className="w-5 h-5" />,
      permission: 'VIEW-MENU-DESPESAS',
      submenu: [
        {
          title: 'Despesas',
          path: '/home/registros-despesas',
          permission: 'VIEW-MENU-DESPESAS-REGISTROS'
        },
        {
          title: 'Ponto Extra',
          path: '/home/registros-despesas-pe',
          permission: 'VIEW-MENU-DESPESAS-PONTOS-EXTRAS'
        },
        {
          title: 'VCG',
          path: '/home/registros-despesas-vcg',
          permission: 'VIEW-MENU-DESPESAS-VCG'
        },
      ]
    },
    {
      title: 'VI',
      icon: <FaBookmark className="w-5 h-5" />,
      permission: 'VIEW-MENU-VI',
      submenu: [
        {
          title: 'Dashboard',
          path: '/home/dashboard-vendas',
          permission: 'ADMIN'
        },
        {
          title: 'Venda Individual',
          path: '/home/historico-vendas-individual',
          permission: 'VIEW_ALL_USERS_HISTORICO_VENDA_INDIVIDUAL'
        },
      ]
    },
  ];

  const toggleSubmenu = (index) => {
    setExpandedMenus(prev => {
      // Se o menu clicado já está aberto, feche-o
      if (prev[index]) {
        return {
          ...prev,
          [index]: false
        };
      }
      
      // Se outro menu está aberto, feche todos e abra apenas o clicado
      // Isso cria um comportamento de accordion (apenas um aberto por vez)
      return {
        [index]: true
      };
    });
  };

  const handleLogout = async () => {
    try {
      // Add your logout logic here
      localStorage.removeItem('token');
      navigate('/');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };


  return (
    <div className="flex h-screen">
      <div className={`h-full min-h-screen bg-base-200 text-white transition-all duration-300 ${isOpen ? 'w-60' : 'w-18'} shadow-lg flex flex-col relative`}>
        {/* Toggle Button */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="absolute -right-3 top-5 bg-base-200 text-white p-1 border-white border-1 rounded-full  hover:bg-white hover:text-base-200 hover:border-base-200"
        >
          <FaBars className="w-3 h-3" />
        </button>

        {/* User Profile Section */}
        <div className="flex flex-col items-center pt-8 pb-3 border-b border-white">
          <div className="relative" onClick={openModal}>
            <div className="w-16 h-16 rounded-full bg-white overflow-hidden cursor-pointer hover:opacity-80 transition-opacity">
              <img
                src={userImgSrc}
                alt="Profile"
                className="w-full h-full object-cover"
              />
            </div>
            {isOpen && (
              <FaRegUser className="absolute bottom-0 right-0 w-6 h-6 bg-base-200 text-white rounded-full p-1 border-1 border-white" />
            )}
          </div>

          {isOpen && (
            <div className="mt-2 text-center" onClick={openModal}>
              <p className="text-sm font-semibold cursor-pointer hover:text-gray-500 rounded transition-colors mb-0.5">
                {userDetails?.username || userDetails?.fullName || ''}
              </p>
              <p className="text-xs cursor-pointer hover:text-gray-500 rounded transition-colors mb-0.5">
                {userDetails?.email || ''}
              </p>
              <p className="text-xs cursor-pointer hover:text-gray-500 rounded transition-colors">
                {userDetails?.colaboradores[0]?.funcao?.nome || ""}
              </p>
            </div>
          )}
        </div>
        {/* Menu Items */}
        <div className="py-1overflow-y-auto flex-grow">
          {menuItems.map((item, index) => (
            <div key={index} className="relative group">
              {hasMenuPermission(item.permission) && (
                <>
                <div
                  className={`flex items-center px-4 ${isOpen ? 'py-3' : 'py-5'} cursor-pointer hover:bg-white hover:text-yellow-950 rounded transition-colors ${item.submenu ? 'justify-between' : ''}`}
                  onClick={() => {
                    if (!isOpen) {
                      // Icon mode: navigate to megamenu page with serializable data only
                      navigate('/megamenu', { 
                        state: { 
                          title: item.title,
                          path: item.path,
                          submenu: item.submenu?.map(sub => ({
                            title: sub.title,
                            path: sub.path,
                            permission: sub.permission,
                            description: sub.description
                          })) || null
                        }
                      });
                    } else {
                      // Open mode: normal behavior
                      item.submenu ? toggleSubmenu(index) : navigate(item.path);
                    }
                  }}
                >
                  <div className="flex items-center relative">
                    <span className="mr-3">{item.icon}</span>
                    {isOpen ? (
                      <span>{item.title}</span>
                    ) : (
                      <span className="absolute -top-4 left-0 text-[9px] text-white whitespace-nowrap pointer-events-none z-50 font-medium max-w-16 text-left leading-tight">
                        {item.title}
                      </span>
                    )}
                  </div>
                  {isOpen && item.submenu && (
                    <FaChevronDown
                      className={`w-5 h-5 transition-transform ${expandedMenus[index] ? 'rotate-180' : ''}`}
                    />
                  )}
                </div>
                </>
              )}
              {isOpen && item.submenu && expandedMenus[index] && (
                <>
                  {/* Backdrop for mobile */}
                  {isMobile && (
                    <div 
                      className="fixed inset-0 bg-black bg-opacity-25 z-40"
                      onClick={() => setExpandedMenus({})}
                    />
                  )}
                  
                  <div className={`bg-base-200 rounded-lg shadow-lg border border-base-300 z-[60] 
                    ${isMobile 
                      ? 'absolute left-full top-0 ml-2 w-64 max-h-96' 
                      : 'relative max-h-48'
                    } overflow-y-auto`}>
                    {item.submenu.map((subItem, subIndex) => (
                      hasMenuPermission(subItem.permission) && (
                        <div
                          key={subIndex}
                          className="flex items-center pl-12 py-2 cursor-pointer hover:bg-white hover:text-yellow-950 rounded transition-colors"
                          onClick={() => {
                            navigate(subItem.path);
                            // Close submenu after navigation on mobile
                            if (isMobile) {
                              setExpandedMenus({});
                            }
                          }}
                        >
                          <FaChevronRight className="w-4 h-4 mr-2" />
                          <span className="text-sm">{subItem.title}</span>
                        </div>
                      )
                    ))}
                  </div>
                </>
              )}
            </div>
          ))}
        </div>

        {/* Logout Button */}
        <div className="border-t border-white pt-2 mt-2">
          <div className="relative group">
            <button
              onClick={handleLogout}
              className="flex items-center w-full px-4 py-2 hover:bg-white hover:text-yellow-950 rounded transition-colors"
            >
              <div className="flex items-center relative">
                <FaSignOutAlt className="w-5 h-5" />
                {isOpen ? (
                  <span className="ml-3">Logout</span>
                ) : (
                  <span className="absolute -top-2 left-0 text-[9px] text-white whitespace-nowrap pointer-events-none z-50 font-medium text-left">
                    Logout
                  </span>
                )}
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Page Content */}
      <div className="flex-1 p-2 sm:p-4 min-h-screen overflow-x-auto bg-base-100">
        {children}
      </div>
      {/* Modal with highest z-index and portal to root */}
      {isModalOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-[9999] flex items-center justify-center"
          style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}
        >
          <div className="relative z-[10000]">
            <CurrentUserModal
              isOpen={isModalOpen}
              onClose={closeModal}
              onSave={handleSave}
              userData={userDetails}
            />
          </div>
        </div>
      )}
    </div>
  );
};
/* 
Sidebar.propTypes = {
  children: PropTypes.node.isRequired,
  user: PropTypes.object
};
 */
