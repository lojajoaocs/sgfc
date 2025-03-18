import { useEffect, useState } from "react";
import { instance } from "../../services/axios";
import Loading from "../Loading";
import { toast } from "react-toastify";
import { FaTimes, FaEdit, FaSave, FaKey } from 'react-icons/fa';
import { errorToastObject } from "../../utils/toastObject";
import AuthorizationModal from "./AuthorizationModal";

export default function UserProfileModal({ userId = '', isOpen, onClose, onSave }) {//onSave }) {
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
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [stores, setStores] = useState([]);
  const [functions, setFunctions] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isNewUser, setIsNewUser] = useState(false);
  const [newUserPassword, setNewUserPassword] = useState('');
  const [confirmNewUserPassword, setConfirmNewUserPassword] = useState('');
  const [showPasswordFields, setShowPasswordFields] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);


  useEffect(() => {
    if (isOpen) {
      setIsLoading(true);
      fetchStores();
      fetchFunctions();

      if (userId) {
        // Editing existing user
        setIsNewUser(false);
        setIsEditing(false);
        setShowPasswordFields(false);
        fetchUserData();
        // Reset password fields
        setPasswordData({
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        });
      } else {
        // Creating new user
        setIsNewUser(true);
        setIsEditing(true);
        resetForm();
        setNewUserPassword('');
        setConfirmNewUserPassword('');
        setIsLoading(false);
      }
    }
  }, [isOpen, userId]);

  const resetForm = () => {
    setFormData({
      username: '',
      email: '',
      fullName: '',
      ativo: true,
      profile_img: '',
      loja_padrao_id: '',
      capacidades: [],
      colaboradores: [],
    });
  };

  const fetchUserData = async () => {
    try {
      const { data } = await instance.post('user/profile/id/', { id: userId });
      setFormData({
        username: data.username || '',
        email: data.email || '',
        fullName: data.fullName || '',
        ativo: data.ativo ?? true,
        profile_img: data.profile_img || '',
        loja_padrao_id: data.loja_padrao_id || '',
        capacidades: data.capacidades || [],
        colaboradores: data.colaboradores || [],
      });
      //console.log('Modal Fetched user data:', data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to fetch user data', errorToastObject, 4000);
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
      const response = await instance.get('funcao/all');
      setFunctions(response.data);
      console.log('Modal Fetched functions:', response.data);
    } catch (error) {
      console.error('Error fetching functions:', error);
      toast.error(error.message, errorToastObject);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setIsLoading(true);

      // Validate form data
      if (!formData.username || !formData.email) {
        toast.error('Username and email are required', errorToastObject);
        setIsLoading(false);
        return;
      }

      if (isNewUser) {
        // Validate password for new users
        if (!newUserPassword) {
          toast.error('Password is required for new users', errorToastObject);
          setIsLoading(false);
          return;
        }

        if (newUserPassword !== confirmNewUserPassword) {
          toast.error('Passwords do not match', errorToastObject);
          setIsLoading(false);
          return;
        }

        // Create new user
        await instance.post('user/create', {
          ...formData,
          password: newUserPassword
        });
        toast.success('User created successfully');
      } else {
        // Update existing user
        await instance.put('user/update/id', {
          id: userId,
          ...formData
        });

        // If password change is requested
        if (showPasswordFields && passwordData.currentPassword && passwordData.newPassword) {
          // Validate password confirmation
          if (passwordData.newPassword !== passwordData.confirmPassword) {
            toast.error('New passwords do not match', errorToastObject);
            setIsLoading(false);
            return;
          }

          // Update password with the specific field names required by the API
          await instance.put('user/update-password/id', {
            id: userId,
            currentPassword: passwordData.currentPassword,
            newPassword: passwordData.newPassword
          });

          toast.success('Password updated successfully');
        }

        toast.success('User updated successfully');
      }

      if (onSave) onSave();
      onClose();
    } catch (error) {
      console.error('Error saving user:', error);
      toast.error(error.response?.data?.message || 'Failed to save user', errorToastObject);
    } finally {
      setIsLoading(false);
      setIsEditing(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : (value ?? '') // Use nullish coalescing to convert null to empty string
    }));
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  return (
    <>
      {isLoading && <Loading />}
      <dialog open={isOpen} className="modal modal-bottom sm:modal-middle">
        <div className="modal-box max-w-2xl">
          <div className="flex justify-between items-center mb-4 border-b pb-4">
            <h3 className="font-bold text-xl">
              {isNewUser ? 'Create New User' : 'User Profile'}
            </h3>
            <button onClick={onClose} className="btn btn-sm btn-circle btn-ghost">
              <FaTimes className="w-6 h-6" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isNewUser && (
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
                    name="ativo"
                    className="toggle toggle-primary"
                    checked={formData.ativo}
                    onChange={handleChange}
                    disabled={!isEditing}
                  />
                </label>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Username</span>
                </label>
                <input
                  type="text"
                  name="username"
                  className="input input-bordered w-full"
                  value={formData.username || ""}
                  onChange={handleChange}
                  disabled={!isEditing}
                  required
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
                  value={formData.email || ''}
                  onChange={handleChange}
                  disabled={!isEditing}
                  required
                />
              </div>
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text">Full Name</span>
              </label>
              <input
                type="text"
                name="fullName"
                className="input input-bordered w-full"
                value={formData.fullName || ''}
                onChange={handleChange}
                disabled={!isEditing}
              />
            </div>

            {/* Password fields for new users */}
            {isNewUser && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Password <span className="text-error">*</span></span>
                  </label>
                  <input
                    type="password"
                    className="input input-bordered w-full"
                    value={newUserPassword || undefined}
                    onChange={(e) => setNewUserPassword(e.target.value)}
                    required
                  />
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Confirm Password <span className="text-error">*</span></span>
                  </label>
                  <input
                    type="password"
                    className="input input-bordered w-full"
                    value={confirmNewUserPassword || undefined}
                    onChange={(e) => setConfirmNewUserPassword(e.target.value)}
                    required
                  />
                </div>
              </div>
            )}

            {/* Password change option for existing users */}
            {!isNewUser && isEditing && (
              <div className="form-control">
                <label className="cursor-pointer label justify-start gap-2">
                  <input
                    type="checkbox"
                    className="checkbox checkbox-primary"
                    checked={showPasswordFields}
                    onChange={() => setShowPasswordFields(!showPasswordFields)}
                  />
                  <span className="label-text">Change Password</span>
                </label>

                {showPasswordFields && (
                  <div className="grid grid-cols-1 gap-4 mt-2">
                    <div className="form-control">
                      <label className="label">
                        <span className="label-text">Current Password <span className="text-error">*</span></span>
                      </label>
                      <input
                        type="password"
                        name="currentPassword"
                        className="input input-bordered w-full"
                        value={passwordData.currentPassword || ''}
                        onChange={handlePasswordChange}
                        required={showPasswordFields}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="form-control">
                        <label className="label">
                          <span className="label-text">New Password <span className="text-error">*</span></span>
                        </label>
                        <input
                          type="password"
                          name="newPassword"
                          className="input input-bordered w-full"
                          value={passwordData.newPassword || ''}
                          onChange={handlePasswordChange}
                          required={showPasswordFields}
                        />
                      </div>

                      <div className="form-control">
                        <label className="label">
                          <span className="label-text">Confirm New Password <span className="text-error">*</span></span>
                        </label>
                        <input
                          type="password"
                          name="confirmPassword"
                          className="input input-bordered w-full"
                          value={passwordData.confirmPassword || ''}
                          onChange={handlePasswordChange}
                          required={showPasswordFields}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Default Store</span>
                </label>
                <select
                  name="loja_padrao_id"
                  className="select select-bordered w-full"
                  value={formData.loja_padrao_id || ''}
                  onChange={handleChange}
                  disabled={!isEditing}
                >
                  <option value="">Select Store</option>
                  {stores.map(store => (
                    <option key={store.id} value={store.id}>
                      {store.nome} - {store.codigo}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text">Function</span>
                </label>
                <select
                  name="funcao_id"
                  className="select select-bordered w-full"
                  value={formData.funcao_id || ''}
                  onChange={handleChange}
                  disabled={!isEditing}
                >
                  <option value="">Select Function</option>
                  {functions.map(func => (
                    <option key={func.id} value={func.id}>
                      {func.nome} - {func.codigo}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="modal-action pt-4 border-t">
              {isNewUser || isEditing ? (
                <>
                  <button
                    type="submit"
                    className="btn btn-primary"
                  >
                    {isNewUser ? 'Create User' : 'Save Changes'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={onClose}
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setIsAuthModalOpen(true)}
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
                </>
              )}
            </div>
          </form>
        </div>
      </dialog>
      {!isNewUser && (
        <AuthorizationModal
          userId={userId}
          isOpen={isAuthModalOpen}
          onClose={() => {
            setIsAuthModalOpen(false);
            // Optionally refresh user data to show updated capacidades
            fetchUserData();
          }}
        />
      )}
    </>
  );
}