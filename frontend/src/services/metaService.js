import { instance } from './axios';

export const metaService = {
  getAllMetas: async () => {
    try {
      const response = await instance.get('meta/all');
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  updateMetaStatus: async (id, ativo) => {
    try {
      const response = await instance.put('meta/update/id', { id, ativo });
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  deleteMeta: async (id) => {
    try {
      const response = await instance.delete('meta/delete/id', { data: { id } });
      return response.data;
    } catch (error) {
      throw error;
    }
  }
};

