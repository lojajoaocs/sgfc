import { instance } from "./axios";

export const userService = {
    fetchAllUsers: () => instance.get("user/allTable"),

    fetchStoreUsers: (lojaId) =>
      instance.post("loja/all-user-loja/loja", { lojaId }),

    fetchStores: () => instance.get('loja/all'),

    checkIsAdmin: () => instance.get('user/current/isAdmin'),

    deleteUser: (userId) =>
      instance.delete(`user/${userId}`),

    updateUser: (userData) =>
      instance.put(`user/update/${userData.id}`, userData),

    updateUserAtivo: (id, ativo) =>
      instance.put('user/update/id', {id, ativo}),

    getUserById: (id) =>
      instance.post('user/profile/id/', { id }),

    updateUserStatus: (userId, status) =>
      instance.patch(`user/update/${userId}`, { ativo: status })
  };