import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BsGoogle } from "react-icons/bs";
import { BsMicrosoft } from 'react-icons/bs';
import logo from '../../assets/sgccs1.jpeg';
import { instance } from '../../services/axios';

import Loading from '../../components/Loading';
import { toast } from 'react-toastify';

export default function LoginPage () {
    const navigate = useNavigate();
    const [isLogin, setIsLogin] = useState(true);
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({
        username: '',
        email: 'admin@admin.com',
        password: '123456'
    });

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
    };

    //const apiBaseUrl = import.meta.env.VITE_BASE_URL_API;

    const handleGoogleLogin = () => {
    if (isLoading) return; // Prevent double clicks
    setIsLoading(true);
    // Use the environment variable correctly
    const apiBaseUrl = import.meta.env.VITE_BASE_URL_API || 'http://localhost:5000/api/';
    // Remove the trailing slash if it exists and then add the path
    const baseUrl = apiBaseUrl.endsWith('/') ? apiBaseUrl.slice(0, -1) : apiBaseUrl;
        window.location.href = `${baseUrl}/ga/auth/google`;
    };

    const handleMicrosoftLogin = () => {
    if (isLoading) return; // Prevent double clicks
    setIsLoading(true);
    // Use the environment variable correctly
    const apiBaseUrl = import.meta.env.VITE_BASE_URL_API || 'http://localhost:5000/api/';
    // Remove the trailing slash if it exists and then add the path
        const baseUrl = apiBaseUrl.endsWith('/') ? apiBaseUrl.slice(0, -1) : apiBaseUrl;
        window.location.href = `${baseUrl}/ma/auth/microsoft`;
    };

    // This function will be called when the OAuth provider redirects back to your app
    const handleSocialLoginCallback = useCallback(async (token, isAdmin, redirectTo) => {
        if (token && !isLoading) {
            setIsLoading(true);
            localStorage.setItem('token', token);
            
            try {
                console.log('Social login successful, redirecting to:', redirectTo);
                // For social login, we now have admin info from URL params
                // Still fetch user data to get complete profile
                const userResponse = await instance.get('user/current');
                window.dispatchEvent(new CustomEvent('user-logged-in', { 
                    detail: {
                        user: userResponse.data,
                        isAdmin: isAdmin,
                        redirectTo: redirectTo
                    }
                }));
                navigate(redirectTo, { replace: true });
            } catch (error) {
                console.error('Social login error:', error);
                toast.error('Error processing login: ' + error.message, {
                    position: "top-center",
                    autoClose: 5000,
                    hideProgressBar: false,
                    closeOnClick: true,
                    pauseOnHover: true,
                    draggable: true,
                    progress: undefined,
                    theme: "light",
                    className: "bg-red-500 text-white font-bold py-2 px-4 rounded-full"
                });
            } finally {
                setIsLoading(false);
            }
        }
    }, [isLoading, navigate]);

    // Check for token in URL when component mounts (for social login callback)
    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const token = urlParams.get('token');
        const error = urlParams.get('error');
        const isAdmin = urlParams.get('isAdmin') === 'true';
        const redirectTo = urlParams.get('redirectTo') || '/home';
        
        if (error) {
            toast.error(error, {
                position: "top-center",
                autoClose: 5000,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: true,
                draggable: true,
                progress: undefined,
                theme: "light",
                className: "bg-red-500 text-white font-bold py-2 px-4 rounded-full"
            });
            // Clean URL
            window.history.replaceState({}, document.title, window.location.pathname);
        } else if (token) {
            handleSocialLoginCallback(token, isAdmin, redirectTo);
        }
    }, [handleSocialLoginCallback]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        // Prevent double submission
        if (isLoading) return;
        
        setIsLoading(true);
        const endpoint = isLogin ? 'login' : 'signup';

        try {
            const response = await instance.post(`auth/${endpoint}`, formData);
            console.log('Success:', response.data);
            localStorage.setItem('token', response.data.token);
            
            if (response.data.user) {
                console.log('Login successful, redirecting to:', response.data.redirectTo);
                // Dispatch event to notify that user is logged in with complete data
                window.dispatchEvent(new CustomEvent('user-logged-in', { 
                    detail: {
                        user: response.data.user,
                        isAdmin: response.data.isAdmin,
                        redirectTo: response.data.redirectTo
                    }
                }));
                navigate(response.data.redirectTo || '/home', { replace: true });
            }

        } catch (error) {
            console.error('Login error:', error);
            toast.error(error.message + ' - ' + error.response?.data?.error, {
                position: "top-center",
                autoClose: 5000,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: true,
                draggable: true,
                progress: undefined,
                theme: "light",
                className: "bg-red-500 text-white font-bold py-2 px-4 rounded-full"
            });
            console.log('Erro login', error.response?.data?.error);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            {(isLoading) && (
                <Loading overlay={true} />
            )}

            <div className=' bg-yellow-950'>
                <div className="flex flex-col md:flex-row h-screen bg-yellow-950 text-white">
                    {/* Left Side */}
                    <div className="flex-1 flex flex-col items-center justify-center bg-yellow-950 text-white p-8">
                        <img
                            src={logo}
                            alt="Logo"
                            className="h-24 mb-4"
                        />
                        <h1 className="text-3xl font-bold mb-2 text-center">Texto</h1>
                        <p className="text-lg text-center">
                            Texto
                        </p>
                    </div>

                    {/* Right Side */}
                    <div className="flex-1 flex items-center justify-center p-8 ">
                        <div className="w-full max-w-md ">
                            <h2 className="text-2xl font-bold mb-4 text-center  text-white">
                                {isLogin ? 'Login' : 'Sign Up'}
                            </h2>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                {!isLogin && (
                                    <div>
                                        <label className="block text-sm font-medium text-white">Username</label>
                                        <input
                                            type="text"
                                            name="username"
                                            value={formData.username}
                                            onChange={handleInputChange}
                                            className="mt-1 w-full p-2 border rounded-md focus:ring focus:ring-indigo-500 focus:border-indigo-500"
                                            required
                                        />
                                    </div>
                                )}
                                <div>
                                    <label className="block text-sm font-medium  text-white">Email</label>
                                    <input
                                        type="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleInputChange}
                                        className="mt-1 w-full p-2 border rounded-md focus:ring focus:ring-indigo-500 focus:border-indigo-500"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium  text-white">Password</label>
                                    <input
                                        type="password"
                                        name="password"
                                        value={formData.password}
                                        onChange={handleInputChange}
                                        className="mt-1 w-full p-2 border rounded-md focus:ring focus:ring-indigo-500 focus:border-indigo-500"
                                        required
                                    />
                                </div>
                                <button
                                    type="submit"
                                    disabled={isLoading}
                                    className={`w-full py-2 px-4 rounded-md border-white border-1 transition-colors ${
                                        isLoading 
                                            ? 'bg-gray-400 text-gray-600 cursor-not-allowed' 
                                            : 'bg-yellow-950 text-white hover:bg-white hover:text-yellow-950'
                                    }`}
                                >
                                    {isLoading ? 'Carregando...' : (isLogin ? 'Login' : 'Sign Up')}
                                </button>
                            </form>

                            <div className="flex items-center justify-between my-4">
                                <span className="h-px w-full bg-gray-300"></span>
                                <span className="px-3 text-white">OU</span>
                                <span className="h-px w-full bg-gray-300"></span>
                            </div>

                            <div className="flex space-x-4 justify-center">
                                <button
                                    onClick={handleGoogleLogin}
                                    disabled={isLoading}
                                    className={`flex items-center space-x-2 p-2 rounded-md border-white border-1 shadow transition-colors ${
                                        isLoading 
                                            ? 'bg-gray-400 text-gray-600 cursor-not-allowed' 
                                            : 'bg-yellow-950 hover:bg-white hover:text-yellow-950'
                                    }`}
                                >
                                    <BsGoogle size={24} />
                                    <span>Login with Google</span>
                                </button>
                                <button
                                    onClick={handleMicrosoftLogin}
                                    disabled={isLoading}
                                    className={`flex items-center space-x-2 p-2 rounded-md border-white border-1 shadow transition-colors ${
                                        isLoading 
                                            ? 'bg-gray-400 text-gray-600 cursor-not-allowed' 
                                            : 'bg-yellow-950 hover:bg-white hover:text-yellow-950'
                                    }`}
                                >
                                    <BsMicrosoft size={24} />
                                    <span>Login with Microsoft</span>
                                </button>
                            </div>

                            <p className="text-center mt-4 text-md text-white">
                                {isLogin ? "Don't have an account?" : 'Already have an account?'}
                                <button
                                    onClick={() => setIsLogin(!isLogin)}
                                    className="text-white hover:border-1 border-white rounded-md py-1 px-1 ml-1"
                                >
                                    {isLogin ? 'Sign Up' : 'Login'}
                                </button>
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};
