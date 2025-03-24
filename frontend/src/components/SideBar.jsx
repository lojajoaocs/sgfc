import { useNavigate } from 'react-router-dom';
import { FaBars, FaSignOutAlt, FaHome, FaTools, FaUsers, FaChartBar,
  FaCog , FaChevronDown, FaChevronRight, FaFile, FaRegUser, FaSignInAlt, FaFileAlt     } from 'react-icons/fa';
import { useState } from 'react';
import PropTypes from 'prop-types';
import avatar from '../assets/avatar.jpg';
import CurrentUserModal from './modal/CurrentUserModal.jsx';
import getCapacidades from '../services/getCapacidades.js';

export default function Sidebar ({ children , user }){
  
  //console.log('sidebar user',user)
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(window.innerWidth < 768);//useState(true);
  const [expandedMenus, setExpandedMenus] = useState({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [userDetails, setUserDetails] = useState(user);
  //console.log('User detail',userDetails)

    const openModal = () => {
        setIsModalOpen(true);
    };
    
    const closeModal = () => {
        setIsModalOpen(false);
    };
    
    const handleSave = (data) => {
        //console.log("Saved User Data:", data);
        setUserDetails(data); // Save the updated user details
        console.log("Updated User Details:", data);
    };

  let userImg;

  let capacidades = [];
  if(user?.capacidades){
    capacidades = getCapacidades(user?.capacidades);
  }
  
  user?.profileImg ? userImg = user?.profileImg : userImg = avatar;  

  const menuItems = [
    {
      title: 'Dashboard',
      icon: <FaHome className="w-5 h-5" />,
      path: '/dashboard',
      capacidade:'COD2'
    },
    {
      title: 'Users',
      icon: <FaUsers className="w-5 h-5" />,
      capacidade:'COD2',
      submenu: [
        { title: 'All Users', 
          path: '/users',
          capacidade:'COD2'
        },
        { title: 'Add User', 
          path: '/users/add',
          capacidade:'COD2'
        }
      ]
    },
    {
      title: 'Reports',
      icon: <FaFile className="w-5 h-5" />,
      capacidade:'COD2',
      submenu: [
        { title: 'Sales Report', path: '/reports/sales' },
        { title: 'Analytics', path: '/reports/analytics' }
      ]
    },
    {
      title: 'Statistics',
      icon: <FaChartBar className="w-5 h-5" />,
      path: '/statistics',
      capacidade:'COD2'
    },
    {
      title: 'Settings',
      icon: <FaTools className="w-5 h-5" />,
      path: '/settings',
      capacidade:'COD2'
    },
    {
      title: 'Cadastros',
      icon: <FaFileAlt  className="w-5 h-5" />,
      capacidade:'COD2',
      submenu: [
        { title: 'Usuários', 
          path: '/home/users',
          capacidade:'COD2'
        },
        { title: 'Categoria de despesa', 
          path: '/users/',
          capacidade:'COD2'
        },
        { title: 'Categoria de Pagamento', 
          path: '/users/',
          capacidade:'COD2'
        },
        { title: 'Campanha', 
          path: '/home/campanhas',
          capacidade:'COD2'
        },
        { title: 'Função', 
          path: '/home/funcoes',
          capacidade:'COD2'
        },
        { title: 'Loja', 
          path: '/home/lojas',
          capacidade:'COD2'
        },
        { title: 'Meta', 
          path: '/users/',
          capacidade:'COD2'
        },
        { title: 'Meta individual', 
          path: '/users/',
          capacidade:'COD2'
        },
        { title: 'Ponto extra', 
          path: '/users/',
          capacidade:'COD2'
        },
        { title: 'Tipo de despesa', 
          path: '/users/',
          capacidade:'COD2'
        },
        { title: 'Venda direta', 
          path: '/users/',
          capacidade:'COD2'
        },
        { title: 'Permissões', 
          path: '/users/',
          capacidade:'COD2'
        }
      ]
    },
  ];

  const toggleSubmenu = (index) => {
    setExpandedMenus(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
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
      <div className={`fixed top-0 left-0 h-screen bg-base-200 text-white transition-all duration-300 ${isOpen ? 'w-60' : 'w-18'} shadow-lg`}>
        {/* Toggle Button */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="absolute -right-3 top-5 bg-base-200 text-white p-1 border-white border-1 rounded-full  hover:bg-white hover:text-base-200 hover:border-base-200"
        >
          <FaBars className="w-3 h-3" />
        </button>

        {/* User Profile Section */}
        <div className="flex flex-col items-center pt-8 pb-6 border-b border-white">
          {/*<div className="relative" onClick={() => setIsProfileOpen(true)}>*/}
          <div className="relative" onClick={openModal}>
            <div className="w-16 h-16 rounded-full bg-white overflow-hidden cursor-pointer hover:opacity-80 transition-opacity">
              <img
                src={!userImg ? avatar : userImg}
                alt="Profile"
                className="w-full h-full object-cover"
              />
            </div>
            {isOpen && (
              <FaRegUser className="absolute bottom-0 right-0 w-6 h-6 bg-base-200 text-white rounded-full p-1 border-1 border-white" />
            )}
          </div>
          {isOpen && (
            <div className="mt-4 text-center" onClick={openModal}>
              <p className="text-sm font-semibold cursor-pointer hover:text-gray-500 rounded transition-colors mb-0.5">
                { user?.username || user?.fullName || ''}
              </p>
              <p className="text-xs cursor-pointer hover:text-gray-500 rounded transition-colors mb-0.5">
                {user?.email || ''}
              </p>
              <p className="text-xs cursor-pointer hover:text-gray-500 rounded transition-colors">
                {user?.colaboradores[0]?.funcao?.nome || ""}
              </p>
            </div>
          )}
        </div>
        {/* Menu Items */}
        <div className="py-4 overflow-y-auto">
          {menuItems.map((item, index) => (
            <div key={index}>
            {(capacidades.includes(item.capacidade) || capacidades.includes('ADMIN')) &&(
              <div
                className={`flex items-center px-4 py-3 cursor-pointer hover:bg-white hover:text-yellow-950 rounded transition-colors ${
                  item.submenu ? 'justify-between' : ''
                }`}
                onClick={() => item.submenu ? toggleSubmenu(index) : navigate(item.path)}
              >
                <div className="flex items-center">
                  <span className="mr-3">{item.icon}</span>
                  {isOpen && <span>{item.title}</span>}
                </div>
                {isOpen && item.submenu && (
                  <FaChevronDown
                    className={`w-5 h-5 transition-transform ${
                      expandedMenus[index] ? 'rotate-180' : ''
                    }`}
                  />
                )}
              </div>
            )}
              {isOpen && item.submenu && expandedMenus[index] && (
                <div className="bg-base-200 rounded-lg max-h-48 overflow-y-auto">
                  {item.submenu.map((subItem, subIndex) => (
                    ((capacidades.includes(subItem.capacidade)
                    || capacidades.includes('ADMIN')) &&
                    <div
                      key={subIndex}
                      className="flex items-center pl-12 py-2 cursor-pointer hover:bg-white hover:text-yellow-950 rounded transition-colors"
                      onClick={() => navigate(subItem.path)}
                    >
                      <FaChevronRight className="w-4 h-4 mr-2" />
                      <span className="text-sm">{subItem.title}</span>
                    </div>)
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Logout Button */}
        <div className="absolute bottom-0 w-full border-t border-white">
          <button
            onClick={handleLogout}
            className="flex items-center w-full px-4 py-3 hover:bg-white hover:text-yellow-950 rounded transition-colors"
          >
            <FaSignOutAlt className="w-5 h-5" />
            {isOpen && <span className="ml-3">Logout</span>}
          </button>
        </div>
      </div>

      {/* Page Content */}
      <div className="flex-1 p-4 ml-64 transition-all duration-300" style={{ marginLeft: isOpen ? '16rem' : '5rem' }}>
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

Sidebar.propTypes = {
  children: PropTypes.node.isRequired,
};

