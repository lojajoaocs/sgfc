import React, { useState, useEffect, useCallback } from 'react';
import { FaSearch } from 'react-icons/fa';
import { toast } from 'react-toastify';
import debounce from 'lodash/debounce';
import { userService } from '../services/userService';
//import { instance } from './../services/axios';
import Table from './Table';
import Loading from './Loading';
import UserProfileModal from './modal/UserProfileModal';
import DeleteModal from './modal/DeleteModal';
import { buildTable } from '../utils/buildTable';

export default function UsersList() {
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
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

  const debouncedSearch = useCallback(
    debounce((term) => setSearchTerm(term), 300),
    []
  );


  const handleActiveChange = async (userId, newStatus) => {
    try {
      await userService.updateUserAtivo(userId, newStatus);
      toast.success('Status updated successfully');
      setUsers(prevUsers => 
        prevUsers.map(user => 
          user.id === userId ? { ...user, ativo: newStatus } : user
        )
      );
      setFilteredUsers(prevFiltered => 
        prevFiltered.map(user => 
          user.id === userId ? { ...user, ativo: newStatus } : user
        )
      );
      selectedStore === 'all' ? fetchInitialData() : fetchStoreUsers();
    } catch (error) {
      console.error('Error updating user status:', error);
      toast.error('Failed to update status');
    }
  };

  const fetchInitialData = useCallback(async () => {
    try {
      const [usersResponse, storesResponse, adminResponse] = await Promise.all([
        userService.fetchAllUsers(),
        userService.fetchStores(),
        userService.checkIsAdmin()
      ]);

      setUsers(usersResponse.data);
      setFilteredUsers(usersResponse.data);
      setStores(storesResponse.data);
      setIsAdmin(adminResponse.data);
      console.log('Initial Data Fetched:', usersResponse.data);

      const cols = buildTable(usersResponse.data, handleEdit, handleDelete, adminResponse.data, handleActiveChange );
      setColumns(cols);
    } catch (error) {
      console.error('Error fetching initial data:', error);
      toast.error('Failed to load initial data');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  const fetchStoreUsers = useCallback(async () => {
    if (selectedStore === 'all') {
      fetchInitialData();
      return;
    }

    setIsLoading(true);
    try {
      const response = await userService.fetchStoreUsers(selectedStore);
      const data = response.data;
      setUsers(data);
      setFilteredUsers(data);
      const cols = buildTable(data, handleEdit, handleDelete, isAdmin,handleActiveChange);
      setColumns(cols);
    } catch (error) {
      console.error('Error fetching store users:', error);
      toast.error('Failed to fetch store users');
    } finally {
      setIsLoading(false);
    }
  }, [selectedStore, isAdmin]);

  useEffect(() => {
    fetchStoreUsers();
  }, [fetchStoreUsers]);

  const filterUsers = useCallback((users, searchTerm, searchBy, activeFilter) => {
    return users.filter(user => {
      const searchValue = searchTerm.toLowerCase();
      const matchesSearch = !searchTerm || user[searchBy]?.toLowerCase().includes(searchValue);
      const matchesActive = activeFilter === 'all' ||
        (activeFilter === 'yes' ? user.ativo : !user.ativo);
      return matchesSearch && matchesActive;
    });
  }, []);

  useEffect(() => {
    const filtered = filterUsers(users, searchTerm, searchBy, activeFilter);
    setFilteredUsers(filtered);
    const cols = buildTable(filtered, handleEdit, handleDelete, isAdmin, handleActiveChange);
    setColumns(cols);
  }, [searchTerm, searchBy, activeFilter, users, filterUsers, isAdmin]);

  const handleDelete = useCallback((id) => {
    setSelectedUserId(id);
    setIsDeleteModalOpen(true);
  }, []);

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      await userService.deleteUser(selectedUserId);
      toast.success('User deleted successfully');
      setIsDeleteModalOpen(false);
      selectedStore === 'all' ? fetchInitialData() : fetchStoreUsers();
    } catch (error) {
      console.error('Error deleting user:', error);
      toast.error('Failed to delete user');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSave = async (userData) => {
    try {
      await userService.updateUser(userData);
      toast.success('User updated successfully');
      selectedStore === 'all' ? fetchInitialData() : fetchStoreUsers();
    } catch (error) {
      console.error('Error updating user:', error);
      toast.error('Failed to update user');
    }
  };

  const handleRowClick = useCallback((row) => {
    setSelectedUserId(row.id);
    setIsModalOpen(true);
  }, []);

  const handleEdit = useCallback((id) => {
    setSelectedUserId(id);
    setIsModalOpen(true);
  }, []);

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
              onChange={(e) => debouncedSearch(e.target.value)}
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

      <UserProfileModal
        userId={selectedUserId}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedUserId(null);
        }}
        onSave={handleSave}
      />

      <DeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
        title="Delete User"
        message="Are you sure you want to delete this user?"
      />
    </div>
  );
}
