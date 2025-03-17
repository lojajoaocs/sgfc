import { useEffect, useState } from "react";
import { instance } from "../../services/axios";
import Loading from "../Loading";
import { toast } from "react-toastify";
import { FaTimes, FaEdit, FaSave, FaKey } from 'react-icons/fa';
import { errorToastObject } from "../../utils/toastObject";

export default function UserProfileModal({ userId ='', isOpen, onClose }) {//onSave }) {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    fullName: '',
    ativo: true,
    profile_img: '',
    loja_padrao_id: '',
    capacidades: [],
    colaboradores: [],
   
  });
  const [stores, setStores] = useState([]);
  const [functions, setFunctions] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen && userId) {
      setIsEditing(false);
      setIsLoading(true);
      fetchUserData();
      fetchStores();
      fetchFunctions();
    }
  }, [isOpen, userId]);

  const fetchUserData = async () => {
    try {
      const { data } = await instance.post('user/profile/id/', { id: userId });
      setFormData(data);
      console.log('Modal Fetched user data:', data);
    } catch (error) {
      toast.error(error.response.data.message, errorToastObject,4000);
    } finally {
      setIsLoading(false);
    }
  };

  

   const fetchStores = async () => {
    try {
      const response = await instance.get('loja/all');
      setStores(response.data);
    } catch (error) {
      toast.error(error.message, errorToastObject);
      console.error('Error fetching stores:', error);
    }
  };


   

  const fetchFunctions = async () => {
    try {
     /*  const response = await instance.get('/functions');
      setFunctions(response.data); */
      setFunctions([]);
    } catch (error) {
      console.error('Error fetching functions:', error);
      toast.error(error.message, errorToastObject);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      //await instance.put(`/users/${userId}`, formData);

      setIsEditing(false);
    } catch (error) {
      console.error('Error updating user:', error);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  return (
    <>
      {isLoading && <Loading />}
      <dialog open={isOpen} className="modal modal-bottom sm:modal-middle">
        <div className="modal-box">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-lg">User Profile</h3>
            <button onClick={onClose} className="btn btn-sm btn-circle btn-ghost">
              <FaTimes className="w-6 h-6" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex justify-between items-center mb-4">
              <button
                type="button"
                onClick={() => setIsEditing(!isEditing)}
                className="btn btn-primary btn-sm"
              >
                {isEditing ? <FaSave className="mr-2" /> : <FaEdit className="mr-2" />}
                {isEditing ? 'Save Changes' : 'Edit Profile'}
              </button>

              <label className="label cursor-pointer">
                <span className="label-text mr-2">Active</span>
                <input
                  type="checkbox"
                  name="active"
                  className="toggle toggle-primary"
                  checked={formData.active}
                  onChange={handleChange}
                  disabled={!isEditing}
                />
              </label>
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text">Username</span>
              </label>
              <input
                type="text"
                name="username"
                className="input input-bordered w-full"
                value={formData.username}
                onChange={handleChange}
                disabled={!isEditing}
              />
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text">Email</span>
              </label>
              <input
                type="email"
                name="email"
                className="input input-bordered w-full"
                value={formData.email}
                onChange={handleChange}
                disabled={!isEditing}
              />
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text">Full Name</span>
              </label>
              <input
                type="text"
                name="fullName"
                className="input input-bordered w-full"
                value={formData.fullName}
                onChange={handleChange}
                disabled={!isEditing}
              />
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text">Store</span>
              </label>
              <select
                name="storeId"
                className="select select-bordered w-full"
                value={formData.storeId}
                onChange={handleChange}
                disabled={!isEditing}
              >
                <option value="">Select Store</option>
                {stores.map(store => (
                  <option key={store.id} value={store.id}>
                    {store.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text">Function</span>
              </label>
              <select
                name="functionId"
                className="select select-bordered w-full"
                value={formData.functionId}
                onChange={handleChange}
                disabled={!isEditing}
              >
                <option value="">Select Function</option>
                {functions.map(func => (
                  <option key={func.id} value={func.id}>
                    {func.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="modal-action">
              <button
                type="button"
                className="btn btn-primary"
                //onClick={() => setIsAuthModalOpen(true)}
                onClick={() => console.log("Open Auth Modal")}
              >
                <FaKey className="mr-2" />
                Manage Authorizations
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={onClose}
              >
                Close
              </button>
            </div>
          </form>
        </div>
      </dialog>
    </>

  )
}
