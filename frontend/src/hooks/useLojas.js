import { useState, useCallback, useEffect } from 'react';
import { toast } from 'react-toastify';
import { errorToastObject } from '../utils/toastObject';
import { lojaService } from '../services/lojaService';

export const useLojas = () => {
  const [lojas, setLojas] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchLojas = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await lojaService.getAllLojas();
      setLojas(data);
    } catch (error) {
      console.error('Failed to fetch lojas:', error);
      toast.error('Falha ao carregar lojas', errorToastObject);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLojas();
  }, [fetchLojas]);

  return { lojas, isLoading, fetchLojas };
};