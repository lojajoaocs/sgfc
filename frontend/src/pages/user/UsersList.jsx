import {  useEffect, useState } from "react";
import { instance } from "../../services/axios";
import { FaTrashAlt, FaEdit, FaSearch,FaFilter   } from 'react-icons/fa';
import UserProfileModal from "../../components/modal/UserProfileModal";
import Table from "../../components/Table";
import Loading from "../../components/Loading";
import UserDeleteModal from "../../components/modal/UserDeleteModal";
import { toast } from "react-toastify";
import { errorToastObject } from "../../utils/toastObject";
import { buildTable } from "../../utils/buildTable";

export default function UsersList() {

  const [users, setUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [stores, setStores] = useState([]);
  const [selectedStore, setSelectedStore] = useState('all');
  const [activeFilter, setActiveFilter] = useState('all');
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [searchField, setSearchField] = useState('name');
  const [searchQuery, setSearchQuery] = useState('');
  //const [columns, setColumns] = useState([]);
  const [tableColumns, setTableColumns] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  

  useEffect(() =>{
    isCurrentAdmin();
    fetchUsersAll(); 
    fetchStores();
  }, []);

  useEffect(() => {
    fetchUsersStore();
  }, [selectedStore]);

  useEffect(() => {
    const setupTable = async () => {
      const columns = await buildTable(filteredUsers || users, handleEdit, handleDelete, isAdmin);
      setTableColumns(columns);
    };
    
    setupTable();
  }, [users, filteredUsers]);
  /* const { data, error, isLoading } = useQueryDinamico("user/all");
  setUsers(data);
  console.log(users)
  if (error) {
    console.error('Error fetching users:', error);
  }
  if (isLoading) {
    console.log('Loading...');
  } */

    async function isCurrentAdmin(){
      try {
        const response = await instance.get('user/current/isAdmin');
        setIsAdmin(response.data);
      } catch (error) {
        toast.error(
          error?.response?.data?.message || 'Error checking admin status',
          errorToastObject
        );
        console.error('Error checking admin status:', error);
        setIsAdmin(false);
      }
    };

  const fetchStores = async () => {
    const { data } = await instance.get('loja/all');

    setStores(data || []);
    //console.log('FETCH STORES API', data)
  };

  const fetchUsersAll = async () => {
    const response = await instance.get("user/allTable");
    //console.log('FETCH USER API', response.data)
    let data = await response.data;
    setUsers(data);
    setFilteredUsers(data);
    const cols = buildTable(data, handleEdit, handleDelete,isAdmin);
    setTableColumns(cols);
    setIsLoading(false);

  };

  const fetchUsersStore = async () => {
    setIsLoading(true);
    if (selectedStore === "all") {
      fetchUsersAll();
      return;
    }
    
    const response = await instance.post("loja/all-user-loja/loja", { lojaId: selectedStore });
    //console.log('FETCH Store API', response.data)
        const data = await response.data;
        setUsers(data);
        setFilteredUsers(data);
        const cols = buildTable(data, handleEdit, handleDelete,isAdmin);
        setTableColumns(cols);
        setIsLoading(false);

    };

  const handleDelete = async (id) => {
    /*  await fetch(`/api/users/${id}`, { method: 'DELETE' });
     fetchUsers(); */
    setSelectedUserId(id);
    setIsDeleteModalOpen(true);

  };
  const handleConfirmDelete = async () => {
    try {
      await instance.delete(`/api/users/${selectedUserId}`);
      setIsDeleteModalOpen(false);
      selectedStore === "all" ? fetchUsersAll() : fetchUsersStore();
    } catch (error) {
      console.error('Error deleting user:', error);
      toast.error(error.response.data.message, errorToastObject);
    }
  };

  const handleSave = async (userData) => {
    await fetch(`/api/users/${userData.id}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    selectedStore === "all" ? fetchUsersAll() : fetchUsersStore();
  };


  const handleRowClick = (row) => {
    ('Row clicked:', row); // Add this to verify click handling
    setSelectedUserId(row.id);
    setIsModalOpen(true);
  };

  
  const handleSearch = async (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    setIsLoading(true);
  
    if (query === '') {
      setFilteredUsers(users);
    } else {
      const filtered = users.filter(user => {
        const searchValue = query.toLowerCase();
        switch (searchField) {
          case 'name':
            return user.fullName?.toLowerCase().includes(searchValue);
          case 'username':
            return user.username?.toLowerCase().includes(searchValue);
          case 'email':
            return user.email?.toLowerCase().includes(searchValue);
          default:
            return false;
        }
      });
      setFilteredUsers(filtered);
    }
    const columns = await buildTable(filteredUsers || users, handleEdit, handleDelete, isAdmin);
    setTableColumns(columns);
    setIsLoading(false);
  };

  const handleEdit = (id) => {
    console.log('Edit user:', id);

  }

  const handleActiveFilter = (value) => {
    setActiveFilter(value);
    const filter = users.filter(user => {
      if (value === 'all') return true;
      return value === 'yes' ? user.ativo : !user.ativo;
    });
    //console.log('Filtered users:', filter);
    const cols = buildTable(filter, handleEdit, handleDelete, isAdmin);
    setTableColumns(cols);
    setFilteredUsers(filter);
  };
  
  
  return (
    <>
      <div className="flex flex-col items-center justify-center mt-4">

        <h2 className="text-2xl font-bold">User List</h2>

        
          <div className="flex justify-between items-center my-4 gap-2">
            <div className="flex items-center gap-2">
              <div className="join">
                <input
                  type="text"
                  placeholder="Pesquisa de usuário..."
                  className="input input-bordered join-item"
                  value={searchQuery}
                  onChange={handleSearch}
                
                />
                <button
                  className="btn btn-primary join-item"
                  onClick={handleSearch}
                >
                  <FaSearch className="w-5 h-5" />
                </button>
              </div>

              <select 
                  value={searchField}
                  onChange={(e) => setSearchField(e.target.value)}
                  className="select select-bordered w-32"
                >
                <option value="name">Nome</option>
                <option value="username">Usuário</option>
                <option value="email">Email</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              {/*<FaFilter  className="w-5 h-5" />*/}
              <select
                className="select select-bordered w-48"
                value={selectedStore}
                onChange={(e) => setSelectedStore(e.target.value)}
              >
                <option value="all">Todas as lojas</option>
                {stores?.map(store => (
                  <option key={store.id} value={store.id}>
                    {store.nome} - {store.codigo}
                  </option>
                ))}
              </select>
            </div>
              <select 
                className="select select-bordered w-32"
                value={activeFilter}
                onChange={(e) => handleActiveFilter(e.target.value)}
              >
                <option value="all">Todos</option>
                <option value="yes">Ativos</option>
                <option value="no">Inativos</option>
              </select>
            
          </div>
          {isLoading ? <Loading /> : (
            <Table
              //columns={columns}
              columns={tableColumns}
              data={filteredUsers || users}
              className="w-full"
              onRowClick={handleRowClick}  // Verify this prop is being passed
            />)}
          {!isLoading &&
            <UserProfileModal
              userId={selectedUserId}
              isOpen={isModalOpen}
              onClose={() => {
                setIsModalOpen(false);
                setSelectedUserId(null);
              }}
              onSave={handleSave}
            />}
          {!isLoading &&
            <UserDeleteModal
              isOpen={isDeleteModalOpen}
              onClose={() => setIsDeleteModalOpen(false)}
              onConfirm={handleConfirmDelete}
              title="Delete User"
              message="Are you sure you want to delete this user?"
            />
          }
        </div>
      </>
      );
}
