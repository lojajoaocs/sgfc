import React, { useState, useEffect } from 'react';
import { FaSearch } from 'react-icons/fa';
import { instance } from '../services/axios';
import Table from './Table';
import Loading from './Loading';
import UserProfileModal from './modal/UserProfileModal';
import UserDeleteModal from './modal/UserDeleteModal';
import { buildTable } from '../utils/buildTable';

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
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    fetchUsersAll();
    fetchStores();
    instance.get('user/current/isAdmin')
    .then(response => setIsAdmin(response.data))
    .catch(() => setIsAdmin(false));
  }, []);

  useEffect(() => {
    fetchUsersStore();
  }, [selectedStore]);

  useEffect(() => {
    const filtered = users.filter(user => {
      const searchValue = searchTerm.toLowerCase();
      const matchesSearch = !searchTerm || user[searchBy]?.toLowerCase().includes(searchValue);
      const matchesActive = activeFilter === 'all' || 
        (activeFilter === 'yes' ? user.ativo : !user.ativo);
      
      return matchesSearch && matchesActive;
    });

    setFilteredUsers(filtered);
    const cols = buildTable(filtered, handleEdit, handleDelete, isAdmin);
    setColumns(cols);
  }, [searchTerm, searchBy, activeFilter, users]);

  const fetchStores = async () => {
    const { data } = await instance.get('loja/all');
    setStores(data);
  };

  const fetchUsersAll = async () => {
    const response = await instance.get("user/allTable");
    let data = await response.data;
    setUsers(data);
    setFilteredUsers(data);
    const cols = buildTable(data, handleEdit, handleDelete, isAdmin);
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
    const data = await response.data;
    setUsers(data);
    setFilteredUsers(data);
    const cols = buildTable(data, handleEdit, handleDelete, isAdmin);
    setColumns(cols);
    setIsLoading(false);
  };

  const handleDelete = (id) => {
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
    await fetch(`/api/users/${userData.id}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    selectedStore === "all" ? fetchUsersAll() : fetchUsersStore();
  };

  const handleRowClick = (row) => {
    setSelectedUserId(row.id);
    setIsModalOpen(true);
  };

  const handleEdit = (id) => {
    console.log('Edit user:', id);
  };

  return (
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
            />
            <button className="btn btn-primary join-item">
              <FaSearch className="w-5 h-5" />
            </button>
          </div>

          <select
            className="select select-bordered w-40"
            value={searchBy}
            onChange={(e) => setSearchBy(e.target.value)}
          >
            <option value="fullName">Nome</option>
            <option value="username">Usuario</option>
            <option value="email">Email</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <select
            className="select select-bordered w-48"
            value={selectedStore}
            onChange={(e) => setSelectedStore(e.target.value)}
          >
            <option value="all">Todas as lojas</option>
            {stores.map(store => (
              <option key={store.id} value={store.id}>
                {store.nome} - {store.codigo}
              </option>
            ))}
          </select>

          <select 
            className="select select-bordered w-32"
            value={activeFilter}
            onChange={(e) => setActiveFilter(e.target.value)}
          >
            <option value="all">Todos</option>
            <option value="yes">Ativos</option>
            <option value="no">Inativos</option>
          </select>
        </div>
      </div>

      {isLoading ? <Loading /> : (
        <Table
          columns={columns}
          data={filteredUsers}
          className="w-full"
          onRowClick={handleRowClick}
        />
      )}

      {!isLoading && (
        <UserProfileModal
          userId={selectedUserId}
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedUserId(null);
          }}
          onSave={handleSave}
        />
      )}

      {!isLoading && (
        <UserDeleteModal
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          onConfirm={handleConfirmDelete}
          title="Delete User"
          message="Are you sure you want to delete this user?"
        />
      )}
    </div>
  );
}
