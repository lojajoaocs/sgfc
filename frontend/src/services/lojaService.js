import { instance } from './axios';

export const lojaService = {
  getAllLojas: async () => {
    const response = await instance.get('loja/all');
    return response.data;
  }};
