import instance from './axios';

export const categoriaDespesaService = {
  getAllCategoriasDespesa: async () => {
    try {
      const response = await instance.get('categoria-despesa/all');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch categorias despesa:', error);
      throw new Error(`Erro ao buscar categorias de despesa: ${error.response?.data?.error || error.message}`);
    }
  },
  
  getCategoriaDespesa: async (id) => {
    try {
      const response = await instance.get('categoria-despesa/id', { params: { id } });
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch categoria despesa with id ${id}:`, error);
      throw new Error(`Erro ao buscar categoria de despesa: ${error.response?.data?.error || error.message}`);
    }
  },
  
  getCategoriasByTipoDespesa: async (tipo_despesa_id) => {
    try {
      const response = await instance.get('categoria-despesa/by-tipo', { params: { tipo_despesa_id } });
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch categorias for tipo despesa with id ${tipo_despesa_id}:`, error);
      throw new Error(`Erro ao buscar categorias por tipo de despesa: ${error.response?.data?.error || error.message}`);
    }
  },
  
  createCategoriaDespesa: async (data) => {
    try {
      const response = await instance.post('categoria-despesa/create', data);
      return response.data;
    } catch (error) {
      console.error('Failed to create categoria despesa:', error);
      throw new Error(`Erro ao criar categoria de despesa: ${error.response?.data?.error || error.message}`);
    }
  },
  
  updateCategoriaDespesa: async (data) => {
    try {
      const response = await instance.put('categoria-despesa/update', data);
      return response.data;
    } catch (error) {
      console.error(`Failed to update categoria despesa with id ${data.id}:`, error);
      throw new Error(`Erro ao atualizar categoria de despesa: ${error.response?.data?.error || error.message}`);
    }
  },
  
  updateCategoriaDespesaStatus: async (id, ativo) => {
    try {
      const response = await instance.put('categoria-despesa/update/status', { id, ativo });
      return response.data;
    } catch (error) {
      console.error(`Failed to update status for categoria despesa with id ${id}:`, error);
      throw new Error(`Erro ao atualizar status da categoria de despesa: ${error.response?.data?.error || error.message}`);
    }
  },
  
  deleteCategoriaDespesa: async (id) => {
    try {
      const response = await instance.delete('categoria-despesa/delete', { data: { id } });
      return response.data;
    } catch (error) {
      console.error(`Failed to delete categoria despesa with id ${id}:`, error);
      throw new Error(`Erro ao excluir categoria de despesa: ${error.response?.data?.error || error.message}`);
    }
  }
};
