import { useEffect, useState, useCallback, useRef } from "react";
import { instance } from "../../services/axios";
import Loading from "../Loading";
import { toast } from "react-toastify";
import { FaTimes, FaEdit, FaKey, FaPlus, FaTrash } from 'react-icons/fa';
import { errorToastObject, successToastObject } from "../../utils/toastObject";
import AuthorizationModal from "./AuthorizationModal";
import { useLojas } from "../../hooks/useLojas";
import { usePermissions } from "../../hooks/usePermissions";
import avatar from '../../assets/avatar.jpg';

export default function UserProfileModal({ userId = '', isOpen, onClose, onSave }) {
  // Custom hooks
  const { lojas: stores, isLoading: isLoadingStores } = useLojas();
  const { isAdmin } = usePermissions();

  // Form state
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

  // Password state
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  // Store-Function state
  const [userStores, setUserStores] = useState([]);
  const [selectedStore, setSelectedStore] = useState('');
  const [selectedFunction, setSelectedFunction] = useState('');

  // UI state
  const [functions, setFunctions] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoadingFunctions, setIsLoadingFunctions] = useState(false);
  const [isLoadingUserData, setIsLoadingUserData] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isNewUser, setIsNewUser] = useState(false);
  const [newUserPassword, setNewUserPassword] = useState('');
  const [confirmNewUserPassword, setConfirmNewUserPassword] = useState('');
  const [showPasswordFields, setShowPasswordFields] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [profileImage, setProfileImage] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [rawColaboradores, setRawColaboradores] = useState([]);

  // Combined loading state
  const isLoading = isLoadingStores || isLoadingFunctions || isLoadingUserData || isSubmitting;

  // Reset form
  const resetForm = useCallback(() => {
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
    setUserStores([]);
    setRawColaboradores([]);
    setImagePreview('');
    setProfileImage(null);
    setNewUserPassword('');
    setConfirmNewUserPassword('');
  }, []);

  // Fetch user data
  const fetchUserData = useCallback(async () => {
    if (!userId) return;

    setIsLoadingUserData(true);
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

      if (data.profile_img) {
        setImagePreview(data.profile_img);
      }

      setRawColaboradores(data.colaboradores || []);

    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to fetch user data', errorToastObject);
      console.error('Error fetching user data:', error);
    } finally {
      setIsLoadingUserData(false);
    }
  }, [userId]);

  // Transform colaboradores data
  useEffect(() => {
    if (rawColaboradores.length > 0 && stores.length > 0 && functions.length > 0) {
      const transformedStores = rawColaboradores.map(col => {
        const store = stores.find(s => s.id === col.loja_id) || {};
        const func = functions.find(f => f.id === col.funcao_id) || {};

        return {
          store_id: col.loja_id,
          function_id: col.funcao_id,
          storeName: store.nome || '',
          storeCode: store.codigo || '',
          functionName: func.nome || '',
          functionCode: func.codigo || '',
          isDefault: col.loja_id === formData.loja_padrao_id
        };
      });

      setUserStores(transformedStores);
    }
  }, [stores, functions, rawColaboradores, formData.loja_padrao_id]);

  // Fetch functions
  const fetchFunctions = useCallback(async () => {
    setIsLoadingFunctions(true);
    try {
      const response = await instance.get('funcao/all');
      setFunctions(response.data);
    } catch (error) {
      console.error('Error fetching functions:', error);
      toast.error(error.message || 'Failed to fetch functions', errorToastObject);
    } finally {
      setIsLoadingFunctions(false);
    }
  }, []);

  const formInitializedRef = useRef(false);

  // Initialize modal
  useEffect(() => {
    if (isOpen) {
      fetchFunctions();
  
      if (userId) {
        setIsNewUser(false);
        setIsEditing(false);
        setShowPasswordFields(false);
        fetchUserData();
        setPasswordData({
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        });
        formInitializedRef.current = true;
      } else {
        setIsNewUser(true);
        setIsEditing(true);
        
        // Only reset if the form hasn't been initialized yet
        if (!formInitializedRef.current) {
          resetForm();
          formInitializedRef.current = true;
        }
      }
    } else {
      // Reset the initialization flag when modal closes
      formInitializedRef.current = false;
    }
  }, [isOpen, userId, fetchFunctions, fetchUserData, resetForm]);

  // Add store-function
  const handleAddStoreFunction = () => {
    if (!selectedStore || !selectedFunction) {
      toast.error('Please select both a store and a function', errorToastObject);
      return;
    }

    const storeExists = userStores.some(item => item.store_id === selectedStore);
    if (storeExists) {
      toast.error('This store is already assigned to the user', errorToastObject);
      return;
    }

    const store = stores.find(s => s.id === selectedStore) || {};
    const func = functions.find(f => f.id === selectedFunction) || {};

    const newStoreFunction = {
      store_id: selectedStore,
      function_id: selectedFunction,
      storeName: store.nome || '',
      storeCode: store.codigo || '',
      functionName: func.nome || '',
      functionCode: func.codigo || '',
      isDefault: userStores.length === 0
    };

    setUserStores(prev => [...prev, newStoreFunction]);
    setSelectedStore('');
    setSelectedFunction('');
  };

  // Remove store
  const handleRemoveStore = (storeId) => {
    const updatedStores = userStores.filter(item => item.store_id !== storeId);

    if (updatedStores.length > 0 && userStores.find(s => s.store_id === storeId)?.isDefault) {
      updatedStores[0].isDefault = true;
    }

    setUserStores(updatedStores);
  };

  // Set default store
  const handleSetDefaultStore = (storeId) => {
    setUserStores(prev =>
      prev.map(item => ({
        ...item,
        isDefault: item.store_id === storeId
      }))
    );
  };

  // Form submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setIsSubmitting(true);

      // Validate required fields
      if (!formData.username || !formData.email) {
        toast.error('Username and email are required', errorToastObject);
        setIsSubmitting(false);
        return;
      }

      // Validate password for new users
      if (isNewUser) {
        if (!newUserPassword) {
          toast.error('Password is required for new users', errorToastObject);
          setIsSubmitting(false);
          return;
        }

        if (newUserPassword !== confirmNewUserPassword) {
          toast.error('Passwords do not match', errorToastObject);
          setIsSubmitting(false);
          return;
        }
      }

      // Validate store assignments - this is the key validation
      if (userStores.length === 0) {
        toast.error('User must be assigned to at least one store', errorToastObject);
        setIsSubmitting(false);
        return;
      }

      // Get default store
      const defaultStore = userStores.find(s => s.isDefault)?.store_id || userStores[0].store_id;

      // Prepare user data
      const userData = {
        username: formData.username,
        email: formData.email,
        fullName: formData.fullName,
        ativo: formData.ativo,
        loja_padrao_id: defaultStore,
        colaboradores: userStores.map(item => ({
          loja_id: item.store_id,
          funcao_id: item.function_id
        }))
      };

      if (!isNewUser) {
        userData.id = userId;
      }

      if (isNewUser) {
        userData.password = newUserPassword;
      }

      // Create or update user
      if (isNewUser) {
        await instance.post('user/create', userData);
        toast.success('User created successfully', successToastObject);
      } else {
        await instance.put('user/update/id', userData);
        toast.success('User updated successfully', successToastObject);
      }

      // Handle profile image upload
      if (profileImage) {
        const imageData = new FormData();
        imageData.append('profile_img', profileImage);

        if (isNewUser) {
          imageData.append('email', formData.email);
          await instance.post('user/upload-profile-image', imageData);
        } else {
          imageData.append('id', userId);
          await instance.put('user/update-profile-image/id', imageData);
        }
      }

      // Handle password update for existing users
      if (!isNewUser && showPasswordFields &&
        passwordData.currentPassword &&
        passwordData.newPassword) {

        if (passwordData.newPassword !== passwordData.confirmPassword) {
          toast.error('New passwords do not match', errorToastObject);
          setIsSubmitting(false);
          return;
        }

        await instance.put('user/update-password/id', {
          id: userId,
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword
        });

        toast.success('Password updated successfully', successToastObject);
      }

      // Call onSave callback and close modal
      if (onSave) onSave();
      onClose();
    } catch (error) {
      console.error('Error saving user:', error);
      toast.error(error.response?.data?.message || 'Failed to save user', errorToastObject);
      // Don't reset the form or change editing state on error
      setIsSubmitting(false);
    }
  };

  // Form field changes
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : (value ?? '')
    }));
  };

  // Password field changes
  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Image upload
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setProfileImage(file);

      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // Permission check
  const canEdit = isAdmin || formData.capacidades?.includes('COD2');

  // If modal is not open, don't render anything
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50"
        onClick={onClose}
      ></div>

      {/* Modal */}
      <div className="flex items-center justify-center min-h-screen p-4">
        <div
          className="relative bg-base-100 rounded-lg shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto text-sm"
          onClick={(e) => e.stopPropagation()}
        >
          {isLoading && <Loading />}

          <div className="p-4">
            {/* Header */}
            <div className="flex justify-between items-center mb-4 border-b pb-2">
              <h3 className="font-bold text-lg">
                {isNewUser ? 'Create New User' : 'User Profile'}
              </h3>
              <button
                type="button"
                onClick={onClose}
                className="btn btn-sm btn-circle btn-ghost"
              >
                <FaTimes className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-3">
              {/* Profile Image */}
              <div className="flex flex-col items-center mb-2">
                <div className="avatar">
                  <div className="w-16 h-16 rounded-full ring ring-primary ring-offset-base-100 ring-offset-2">
                    <img
                      src={imagePreview || formData.profile_img || avatar}
                      alt="Profile"
                      className="object-cover"
                    />
                  </div>
                </div>

                {isEditing && (
                  <div className="form-control mt-1 w-full">
                    <label className="label py-0">
                      <span className="label-text text-xs">Change Profile Picture</span>
                    </label>
                    <input
                      type="file"
                      className="file-input file-input-bordered file-input-xs w-full max-w-xs"
                      accept="image/*"
                      onChange={handleImageChange}
                    />
                  </div>
                )}
              </div>

              {/* Edit/Active Toggle */}
              {!isNewUser && (
                <div className="flex justify-between items-center mb-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (isEditing) {
                        setIsEditing(false);
                        fetchUserData();
                      } else {
                        setIsEditing(true);
                      }
                    }}
                    className="btn btn-primary btn-xs"
                    disabled={!canEdit || isLoading}
                  >
                    {isEditing ? <FaTimes className="mr-1" /> : <FaEdit className="mr-1" />}
                    {isEditing ? 'Cancel' : 'Edit'}
                  </button>

                  <label className="label cursor-pointer">
                    <span className="label-text mr-2 text-xs">Active</span>
                    <input
                      type="checkbox"
                      name="ativo"
                      className="toggle toggle-primary toggle-xs"
                      checked={formData.ativo}
                      onChange={handleChange}
                      disabled={!isEditing || !canEdit || isLoading}
                    />
                  </label>
                </div>
              )}

              {/* Basic Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <div className="form-control">
                  <label className="label py-0">
                    <span className="label-text text-xs">Username</span>
                  </label>
                  <input
                    type="text"
                    name="username"
                    className="input input-bordered input-sm w-full"
                    value={formData.username || ""}
                    onChange={handleChange}
                    disabled={!isEditing || isLoading}
                    required
                  />
                </div>

                <div className="form-control">
                  <label className="label py-0">
                    <span className="label-text text-xs">Email</span>
                  </label>
                  <input
                    type="email"
                    name="email"
                    className="input input-bordered input-sm w-full"
                    value={formData.email || ''}
                    onChange={handleChange}
                    disabled={!isEditing || isLoading}
                    required
                  />
                </div>
              </div>

              <div className="form-control">
                <label className="label py-0">
                  <span className="label-text text-xs">Full Name</span>
                </label>
                <input
                  type="text"
                  name="fullName"
                  className="input input-bordered input-sm w-full"
                  value={formData.fullName || ''}
                  onChange={handleChange}
                  disabled={!isEditing || isLoading}
                />
              </div>

              {/* Password fields for new users */}
              {isNewUser && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <div className="form-control">
                    <label className="label py-0">
                      <span className="label-text text-xs">Password <span className="text-error">*</span></span>
                    </label>
                    <input
                      type="password"
                      className="input input-bordered input-sm w-full"
                      value={newUserPassword || ''}
                      onChange={(e) => setNewUserPassword(e.target.value)}
                      disabled={isLoading}
                      required
                    />
                  </div>

                  <div className="form-control">
                    <label className="label py-0">
                      <span className="label-text text-xs">Confirm Password <span className="text-error">*</span></span>
                    </label>
                    <input
                      type="password"
                      className="input input-bordered input-sm w-full"
                      value={confirmNewUserPassword || ''}
                      onChange={(e) => setConfirmNewUserPassword(e.target.value)}
                      disabled={isLoading}
                      required
                    />
                  </div>
                </div>
              )}

              {/* Password change option for existing users */}
              {!isNewUser && isEditing && (
                <div className="form-control">
                  <label className="cursor-pointer label justify-start gap-2 py-0">
                    <input
                      type="checkbox"
                      className="checkbox checkbox-primary checkbox-xs"
                      checked={showPasswordFields}
                      onChange={() => setShowPasswordFields(!showPasswordFields)}
                      disabled={isLoading}
                    />
                    <span className="label-text text-xs">Change Password</span>
                  </label>

                  {showPasswordFields && (
                    <div className="grid grid-cols-1 gap-2 mt-1">
                      <div className="form-control">
                        <label className="label py-0">
                          <span className="label-text text-xs">Current Password <span className="text-error">*</span></span>
                        </label>
                        <input
                          type="password"
                          name="currentPassword"
                          className="input input-bordered input-sm w-full"
                          value={passwordData.currentPassword || ''}
                          onChange={handlePasswordChange}
                          disabled={isLoading}
                          required={showPasswordFields}
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <div className="form-control">
                          <label className="label py-0">
                            <span className="label-text text-xs">New Password <span className="text-error">*</span></span>
                          </label>
                          <input
                            type="password"
                            name="newPassword"
                            className="input input-bordered input-sm w-full"
                            value={passwordData.newPassword || ''}
                            onChange={handlePasswordChange}
                            disabled={isLoading}
                            required={showPasswordFields}
                          />
                        </div>

                        <div className="form-control">
                          <label className="label py-0">
                            <span className="label-text text-xs">Confirm New Password <span className="text-error">*</span></span>
                          </label>
                          <input
                            type="password"
                            name="confirmPassword"
                            className="input input-bordered input-sm w-full"
                            value={passwordData.confirmPassword || ''}
                            onChange={handlePasswordChange}
                            disabled={isLoading}
                            required={showPasswordFields}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Store Assignments Section */}
              <div className="form-control mt-2">
                <h3 className="text-sm font-semibold mb-1">Store Assignments</h3>

                {/* Current store assignments */}
                {userStores.length > 0 && (
                  <div className="overflow-x-auto mb-2">
                    <table className="table table-xs w-full">
                      <thead>
                        <tr>
                          <th>Store</th>
                          <th>Function</th>
                          <th>Default</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {userStores.map((item) => (
                          <tr key={item.store_id}>
                            <td>{item.storeName} ({item.storeCode})</td>
                            <td>{item.functionName} ({item.functionCode})</td>
                            <td>
                              <input
                                type="radio"
                                name="defaultStore"
                                className="radio radio-primary radio-xs"
                                checked={item.isDefault}
                                onChange={() => handleSetDefaultStore(item.store_id)}
                                disabled={!isEditing || userStores.length === 1}
                              />
                            </td>
                            <td>
                              {isEditing && (
                                <button
                                  type="button"
                                  className="btn btn-error btn-xs btn-square"
                                  onClick={() => handleRemoveStore(item.store_id)}
                                  disabled={userStores.length === 1} // Can't remove the last store
                                >
                                  <FaTrash className="w-3 h-3" />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Add new store assignment (only in edit mode) */}
                {isEditing && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 p-2 bg-base-200 rounded-lg">
                    <div className="form-control">
                      <label className="label py-0">
                        <span className="label-text text-xs">Store</span>
                      </label>
                      <select
                        className="select select-bordered select-sm w-full"
                        value={selectedStore}
                        onChange={(e) => setSelectedStore(e.target.value)}
                        disabled={isLoading}
                      >
                        <option value="">Select Store</option>
                        {stores.map(store => (
                          <option
                            key={store.id}
                            value={store.id}
                            disabled={userStores.some(item => item.store_id === store.id)}
                          >
                            {store.nome} - {store.codigo}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-control">
                      <label className="label py-0">
                        <span className="label-text text-xs">Function</span>
                      </label>
                      <select
                        className="select select-bordered select-sm w-full"
                        value={selectedFunction}
                        onChange={(e) => setSelectedFunction(e.target.value)}
                        disabled={isLoading || !selectedStore}
                      >
                        <option value="">Select Function</option>
                        {functions.map(func => (
                          <option key={func.id} value={func.id}>
                            {func.nome} - {func.codigo}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-control justify-end">
                      <label className="label py-0 opacity-0">
                        <span className="label-text text-xs">Add</span>
                      </label>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={handleAddStoreFunction}
                        disabled={!selectedStore || !selectedFunction || isLoading}
                      >
                        <FaPlus className="mr-1" /> Add
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Form Actions */}
              <div className="pt-2 border-t mt-2 flex justify-end gap-2">
                {isNewUser ? (
                  <>
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      disabled={isLoading}
                    >
                      {isSubmitting ? (
                        <span className="loading loading-spinner loading-xs"></span>
                      ) : 'Create User'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={onClose}
                      disabled={isLoading}
                    >
                      Cancel
                    </button>
                  </>
                ) : !isEditing ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setIsAuthModalOpen(true);
                      }}
                      disabled={!canEdit || isLoading}
                    >
                      <FaKey className="mr-1" />
                      Manage Authorizations
                    </button>

                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={onClose}
                      disabled={isLoading}
                    >
                      Close
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      disabled={isLoading}
                    >
                      {isSubmitting ? (
                        <span className="loading loading-spinner loading-xs"></span>
                      ) : 'Save Changes'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        setIsEditing(false);
                        fetchUserData();
                      }}
                      disabled={isLoading}
                    >
                      Cancel
                    </button>
                  </>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Authorization Modal */}
      {isAuthModalOpen && (
        <AuthorizationModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          userId={userId}
          // Pass the complete user data object
          userData={{
            username: formData.username,
            email: formData.email,
            fullName: formData.fullName,
            profile_img: formData.profile_img || imagePreview
          }}
          // Pass the user's capacidades
          userCapacidades={formData.capacidades || []}
          // Pass the admin status
          isCurrentUserAdmin={isAdmin}
          onSave={() => {
            fetchUserData();
            setIsAuthModalOpen(false);
          }}
        />
      )}
    </div>
  );
}

