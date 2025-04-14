import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getfuncao } from '../services/getFuncao';
import Loading from '../components/Loading';
import { toast } from 'react-toastify';

export const CallbackPage = () => {
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        const handleCallback = async () => {
            try {
                const params = new URLSearchParams(location.search);
                const token = params.get('token');
                
                if (token) {
                    localStorage.setItem('token', token);
                    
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
