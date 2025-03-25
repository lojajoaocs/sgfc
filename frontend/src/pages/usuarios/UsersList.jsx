import { useCallback, useEffect, useRef, useState } from "react";
import { instance } from "../../services/axios";
import { FaTrashAlt, FaEdit, FaSearch, FaFilter, FaPlus } from 'react-icons/fa';
import UserProfileModal from "../../components/modal/UserProfileModal";
import Table from "../../components/Table";
import Loading from "../../components/Loading";
import DeleteModal from "../../components/modal/DeleteModal";
import { toast } from "react-toastify";
import { errorToastObject } from "../../utils/toastObject";
import { buildTable } from "../../utils/buildTable";
import { capacidades } from "../../utils/capacidades";

export default function UsersList() {

  const [users, setUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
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
  const [capacidadesArray, setCapacidadesArray] = useState([]);
  const [deleteMessage, setDeleteMessage] = useState("Are you sure you want to delete this user?");
  const [currentUser, setCurrentUser] = useState(false);

  const tableNeedsRebuild = useRef(true);

  const handleActiveChange = useCallback(async (id, currentStatus) => {
    try {
      // Check if user is admin before allowing status change
      if (!isAdmin) {
        toast.warning('Only administrators can change user status', errorToastObject);
        return;
      }

      setIsLoading(true);

      if(id===currentUser.id && currentStatus){
        toast.warning('Você esta desabilitando a sua conta e será deslogado', errorToastObject);
        return;
      }

      // Call API to update user status
      await instance.put('user/update/id', {
        id,
        ativo: !currentStatus
      });

      toast.success('User status updated successfully');

      // Refresh the user list based on current filter
      if (selectedStore === "all") {
        await fetchUsersAll();
      } else {
        await fetchUsersStore();
      }
    } catch (error) {
      console.error('Error updating user status:', error);
      toast.error(
        error?.response?.data?.message || 'Failed to update user status',
        errorToastObject
      );
    } finally {
      setIsLoading(false);
    }
  }, [isAdmin, selectedStore]); // Add dependencies here

  // Improved handleDelete function
  const handleDelete = useCallback(async (id) => {
    // Check if user is admin before allowing deletion
    if (!isAdmin) {
      toast.warning('Only administrators can delete users', errorToastObject);
      return;
    }

    // Get user name for confirmation message
    const userToDelete = users.find(user => user.id === id);
    const userName = userToDelete ? (userToDelete.fullName || userToDelete.username) : 'this user';

    // Set selected user and custom message
    setSelectedUserId(id);
    setDeleteMessage(`Are you sure you want to delete ${userName}? This action cannot be undone.`);
    setIsDeleteModalOpen(true);
  }, [isAdmin, users]); // Add dependencies here

  const handleAddUser = () => {
    setSelectedUserId(null); // No user ID means creating a new user
    setIsModalOpen(true);
  };


  useEffect(() => {
    const setup = async () => {
      setIsLoading(true);
      await isCurrentAdmin();
      await fetchStores();
      await fetchUsersAll();
      setIsLoading(false);
    };

    setup();
  }, []);

  useEffect(() => {
    fetchUsersStore();
  }, [selectedStore]);

  useEffect(() => {
    if (!tableNeedsRebuild.current) return;
    
    const setupTable = async () => {
      console.log('Building table...'); // Add this to track when it's called
      const columns = await buildTable(filteredUsers || users, handleEdit, handleDelete, isAdmin, handleActiveChange, capacidadesArray);
      setTableColumns(columns);
      tableNeedsRebuild.current = false;
    };
    
    if (users.length > 0 || filteredUsers.length > 0) {
      setupTable();
    }
  }, [users, filteredUsers, isAdmin, handleActiveChange, handleDelete, capacidadesArray]);
  /* const { data, error, isLoading } = useQueryDinamico("user/all");
  setUsers(data);
  console.log(users)
  if (error) {
    console.error('Error fetching users:', error);
  }
  if (isLoading) {
    console.log('Loading...');
  } */

  async function isCurrentAdmin() {
    try {
      const response = await instance.get('user/current/isAdmin');
      const adminStatus = response.data.isAdmin;
      setCurrentUser(response.data?.user);
      setIsAdmin(adminStatus);
      if (response.data?.user?.capacidades) {
        setCapacidadesArray(capacidades(response.data?.user?.capacidades))
      } else {
        setCapacidadesArray([])
      }
    } catch (error) {
      toast.error(
        error?.message || 'Error checking admin status',
        errorToastObject
      );
      console.error('Error checking admin status:', error);
      setIsAdmin(false);
      return false
    }
  };

  const fetchStores = async () => {
    const { data } = await instance.get('loja/all');

    setStores(data || []);
    //console.log('FETCH STORES API', data)
  };

  const fetchUsersAll = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await instance.get("user/allTable");
      let data = await response.data;
      setUsers(data);
      setFilteredUsers(data);
      setAllUsers(data);
      setIsLoading(false);
    } catch (error) {
      console.error('Error fetching users:', error);
      setIsLoading(false);
    }
    tableNeedsRebuild.current = true;
  }, []);

  const fetchUsersStore = useCallback(async () => {
    setIsLoading(true);
    
    if (selectedStore === "all") {
      // Instead of calling fetchUsersAll() which makes another API call,
      // we can just fetch all users once and store them in a separate state
      if (allUsers.length > 0) {
        // Use cached data if available
        setUsers(allUsers);
        setFilteredUsers(allUsers);
        setIsLoading(false);
      } else {
        // Only fetch if we don't have the data
        await fetchUsersAll();
      }
      return;
    }
  
    try {
      const response = await instance.post("loja/all-user-loja/loja", { lojaId: selectedStore });
      const data = await response.data;
      setUsers(data);
      setFilteredUsers(data);
    } catch (error) {
      console.error('Error fetching store users:', error);
      toast.error('Failed to fetch users for this store', errorToastObject);
    } finally {
      setIsLoading(false);
    }
  }, [selectedStore, allUsers, fetchUsersAll]);

  const handleConfirmDelete = async () => {
    try {
      await instance.delete('user/delete/id', { data: { id: selectedUserId } });
      toast.success('User deleted successfully', { selectedUserId });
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
    //tableNeedsRebuild.current = true;
    //const columns = await buildTable(filteredUsers || users, handleEdit, handleDelete, isAdmin, handleActiveChange, capacidadesArray);
    //setTableColumns(columns);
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
    //const cols = buildTable(filter, handleEdit, handleDelete, isAdmin, handleActiveChange, capacidadesArray);
    //setTableColumns(cols);
    //tableNeedsRebuild.current = true;
    setFilteredUsers(filter);
  };

  return (
    <>
      <div className="flex flex-col items-center justify-center mt-4">

        <h2 className="text-2xl font-bold my-4">User List</h2>
        <button
          onClick={handleAddUser}
          className="btn btn-primary mb-4 md:mb-0 bg-base-200 border-white hover:bg-white hover:border-base-200 hover:text-base-200"
        >
          <FaPlus className="mr-2" />
          Add User
        </button>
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
          <DeleteModal
            isOpen={isDeleteModalOpen}
            onClose={() => setIsDeleteModalOpen(false)}
            onConfirm={handleConfirmDelete}
            title="Delete User"
            message={deleteMessage}
          />
        }
      </div>
    </>
  );
}
