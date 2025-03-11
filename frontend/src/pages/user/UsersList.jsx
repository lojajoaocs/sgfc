import { useEffect, useState } from "react";
import { instance } from "../../services/axios";
import { FaTrashAlt, FaEdit, FaSearch,FaFilter   } from 'react-icons/fa';
import UserProfileModal from "../../components/modal/UserProfileModal";
import Table from "../../components/Table";
import Loading from "../../components/Loading";
import UserDeleteModal from "../../components/modal/UserDeleteModal";
//import avatar from '../../assets/avatar.jpg';
import { buildTable } from "../../utils/buildTable";

export default function UsersList() {

  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [stores, setStores] = useState([]);
  const [selectedStore, setSelectedStore] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [searchBy, setSearchBy] = useState('username');
  const [activeFilter, setActiveFilter] = useState('all');
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [columns, setColumns] = useState([]);

  useEffect(() => {
    fetchUsersAll();
  }, []);

  useEffect(() => {
    fetchStores();
  }, []);

  useEffect(() => {
    fetchUsersStore();
  }, [selectedStore]);

  
  /* const { data, error, isLoading } = useQueryDinamico("user/all");
  setUsers(data);
  console.log(users)
  if (error) {
    console.error('Error fetching users:', error);
  }
  if (isLoading) {
    console.log('Loading...');
  } */
  const fetchStores = async () => {
    const { data } = await instance.get('loja/all');
    setStores(data);
    //console.log('FETCH STORES API', data)
  };

  const fetchUsersAll = async () => {
    const response = await instance.get("user/allTable");
    //console.log('FETCH USER API', response.data)
    let data = await response.data;
    setUsers(data);
    setFilteredUsers(data);
    const cols = buildTable(data, handleEdit, handleDelete);
    setColumns(cols);
    setIsLoading(false);

  };
  const fetchUsersStore = async () => {
    setIsLoading(true);
    if (selectedStore === "all") {
      fetchUsersAll();
      return;
    }
    
    const response = await instance.post("loja/all-user-loja/loja", { lojaId: selectedStore });
    console.log('FETCH Store API', response.data)
    const data = await response.data;
    setUsers(data);
    setFilteredUsers(data);
    const cols = buildTable(data, handleEdit, handleDelete);
    setColumns(cols);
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
    }
  };

  const handleSave = async (userData) => {
    await fetch(`/api/users/${userData._id}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    selectedStore === "all" ? fetchUsersAll() : fetchUsersStore();
  };


  const handleRowClick = (row) => {
    //('Row clicked:', row); // Add this to verify click handling
    setSelectedUserId(row._id);
    setIsModalOpen(true);
  };

  const handleSearch = async () => {
    /* if(searchBy === 'username' && selectedStore === 'all'){ 
      const response = await instance.post("user/", { username: searchTerm });
      const { data } = await axios.get(url); 
      setUsers(data);
      setFilteredUsers(data);
      const cols = buildTable(data, handleEdit, handleDelete);
      setColumns(cols);
    }  */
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
    console.log('Filtered users:', filter);
    const cols = buildTable(filter, handleEdit, handleDelete);
    setColumns(cols);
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
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                />
                <button
                  className="btn btn-primary join-item"
                  onClick={handleSearch}
                >
                  <FaSearch className="w-5 h-5" />
                </button>
              </div>

              <select
                className="select select-bordered w-40"
                value={searchBy}
                onChange={(e) => setSearchBy(e.target.value)}
              >
                <option value="name">Nome</option>
                <option value="username">Username</option>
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
                {stores.map(store => (
                  <option key={store._id} value={store._id}>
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
              columns={columns}
              data={filteredUsers}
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