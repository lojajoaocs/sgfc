import instance from './axios';

export const tipoDespesaService = {
  getAllTiposDespesa: async () => {
    try {
      const response = await instance.get('tipo-despesa/all');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch tipos despesa:', error);
      throw new Error(`Erro ao buscar tipos de despesa: ${error.response?.data?.error || error.message}`);
    }
  },
  
  getTipoDespesa: async (id) => {
    try {
      const response = await instance.get('tipo-despesa/id', { params: { id } });
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch tipo despesa with id ${id}:`, error);
      throw new Error(`Erro ao buscar tipo de despesa: ${error.response?.data?.error || error.message}`);
    }
  },
  
  createTipoDespesa: async (data) => {
    try {
      const response = await instance.post('tipo-despesa/create', data);
      return response.data;
    } catch (error) {
      console.error('Failed to create tipo despesa:', error);
      throw new Error(`Erro ao criar tipo de despesa: ${error.response?.data?.error || error.message}`);
    }
  },
  
  updateTipoDespesa: async (data) => {
    try {
      const response = await instance.put('tipo-despesa/update', data);
      return response.data;
    } catch (error) {
      console.error(`Failed to update tipo despesa with id ${data.id}:`, error);
      throw new Error(`Erro ao atualizar tipo de despesa: ${error.response?.data?.error || error.message}`);
    }
  },
  
  updateTipoDespesaStatus: async (id, ativo) => {
    try {
      const response = await instance.put('tipo-despesa/update/status', { id, ativo });
      return response.data;
    } catch (error) {
      console.error(`Failed to update status for tipo despesa with id ${id}:`, error);
      throw new Error(`Erro ao atualizar status do tipo de despesa: ${error.response?.data?.error || error.message}`);
    }
  },
  
  deleteTipoDespesa: async (id) => {
    try {
      const response = await instance.delete('tipo-despesa/delete', { data: { id } });
      return response.data;
    } catch (error) {
      console.error(`Failed to delete tipo despesa with id ${id}:`, error);
      throw new Error(`Erro ao excluir tipo de despesa: ${error.response?.data?.error || error.message}`);
    }
  }
};
