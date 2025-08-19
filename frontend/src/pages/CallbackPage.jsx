import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getfuncao } from '../services/getFuncao';
import Loading from '../components/Loading';
import { toast } from 'react-toastify';
import { useQueryClient } from '@tanstack/react-query';

export const CallbackPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const queryClient = useQueryClient();

    useEffect(() => {
        const handleCallback = async () => {
            try {
                const params = new URLSearchParams(location.search);
                const token = params.get('token');
                
                if (token) {
                    // Token is already set in cookies by the backend OAuth callback
                    // No need to store in localStorage since we use cookies for authentication
                    
                    // Clear React Query cache to ensure fresh user data is loaded
                    queryClient.clear();
                    
                    const codigoFuncao = await getfuncao();
                    
                    if (codigoFuncao === 'ADMIN') {
                        navigate('/admin');
                    } else {
                        navigate('/home');
                    }
                } else {
                    toast.error('Authentication failed. No token received.');
                    navigate('/login');
                }
            } catch (error) {
                toast.error('Error during authentication: ' + error.message);
                navigate('/login');
            }
        };

        handleCallback();
    }, [location, navigate]);

    return <Loading />;
};

export default CallbackPage;
