import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BsGoogle } from "react-icons/bs";
import { BsMicrosoft } from 'react-icons/bs';
import logo from '../../assets/sgccs1.jpeg';
import { instance } from '../../services/axios';
import { getfuncao } from '../../services/getFuncao';
//import { showToast } from '../../components/ShowToast';

//import { useQueryDinamico } from '../../hooks/queryDinamico'
import Loading from '../../components/Loading';
import { toast } from 'react-toastify';



export const LoginPage = () => {
    const navigate = useNavigate();
    const [isLogin, setIsLogin] = useState(true);
    const [isLoading, setIsLoading] = useState(false);
    //const [error, setError] = useState(null);
    const [formData, setFormData] = useState({
        username: '',
        email: 'galaxybc.bc2@gmail.com',
        password: '123456'
    });

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
    };

    const handleSubmit = async (e) => {
        setIsLoading(true)
        e.preventDefault();
        const endpoint = isLogin ? 'login' : 'signup';

        try {
            const response = await instance.post(`auth/${endpoint}`, formData);
            console.log('Success:', response.data);
            // Handle success response
            //add(response.data.token,'token')// add com criptografia
            localStorage.setItem('token', response.data.token);

            /* // Store user data if needed
            add(JSON.stringify(response.data.user),'user');
            //localStorage.setItem('user', JSON.stringify(response.data.user));
    
            const user = JSON.parse(get('user'));
            setLogin_success(!login_success);
            //setTimeout(setLogin_success(!login_success),3000);
        
            // Clear any existing errors
            // setError('');
    
            // Redirect to home page */
            /* const user = response.data.user;
            //console.log('user LOGIN', user);
        
            user.capacidades.forEach((item) => (
                capacidades.push(item.codigo)

            ));
            //console.log('capacidades LOGIN', capacidades);
            */
            //const token = get('token');
            const codigoFuncao = await getfuncao();
            //const { data, error, isLoading } = useQueryDinamico("user/current");

            if (codigoFuncao === 'ADMIN') {
                //navigate('/admin',{ state: { user } });
                setIsLoading(false);
                navigate('/admin');
            } else {
                setIsLoading(false);
                navigate('/home');
            }

        } catch (error) {
            //setError(error); // Handle the error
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
            /* setTimeout(() => {
                    setError('');
                    }, 4000); // Hide the alert after 5 seconds */

        }
        setIsLoading(false)
    };



    return (
        <>
            {(isLoading) && (
                <Loading />
            )}

            <div className=' bg-yellow-950'>
             
                    <div className="flex flex-col md:flex-row h-screen bg-yellow-950 text-white">
                        {/* Left Side */}
                        <div className="flex-1 flex flex-col items-center justify-center bg-yellow-950 text-white p-8">
                            <img
                                src={logo} // Replace with your logo path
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
                                        className="w-full bg-yellow-950 border-white border-1 text-white py-2 px-4 rounded-md hover:bg-white hover:text-yellow-950"
                                    >
                                        {isLogin ? 'Login' : 'Sign Up'}
                                    </button>
                                </form>

                                <div className="flex items-center justify-between my-4">
                                    <span className="h-px w-full bg-gray-300"></span>
                                    <span className="px-3 text-white">OU</span>
                                    <span className="h-px w-full bg-gray-300"></span>
                                </div>

                                <div className="flex space-x-4 justify-center">
                                    <button
                                        className="flex items-center space-x-2 bg-yellow-950 border-white border-1 p-2 rounded-md shadow hover:bg-white hover:text-yellow-950"
                                    >
                                        <BsGoogle size={24} />
                                        <span>Login with Google</span>
                                    </button>
                                    <button
                                        className="flex items-center space-x-2 bg-yellow-950 p-2 rounded-md border-white border-1 shadow hover:bg-white hover:text-yellow-950"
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

//export default LoginPage;