import { useEffect, useState, useCallback, useRef } from "react";
import Loading from "../Loading";
import { toast } from "react-toastify";
import { FaTimes, FaEdit, FaKey, FaPlus, FaTrash, FaFileUpload, FaEye } from 'react-icons/fa';
import { errorToastObject } from "../../utils/toastObject";
import AuthorizationModal from "./AuthorizationModal";
import ComprovanteModal from "./ComprovanteModal"; // Import the existing modal for image preview
import { useLojas } from "../../hooks/useLojas";
import { usePermissions } from "../../hooks/usePermissions";
import useUsuarios from "../../hooks/useUsuarios";
import avatar from '../../assets/avatar.jpg';
import { instance } from "../../services/axios";
import { haveUserRecordsChanged } from "../../utils/recordComparison";

export default function UserProfileModal({ userId = '', isOpen, onClose, onSave }) {
  // Custom hooks
  const { lojas: stores, isLoading: isLoadingStores } = useLojas();
  const { isAdmin } = usePermissions();
  const {
    useUserById,
    updateColaborador,
    createColaborador,
    // uploadProfileImage,
    deleteProfileImage,
    useProfileImageUrl,
    updatePassword,
    isUpdating,
    isCreating,
    isUploadingImage,
    isDeletingImage,
    isUpdatingPassword
  } = useUsuarios();

  // Use the useUserById hook if userId is provided
  const {
    data: userData,
    isLoading: isLoadingUserData,
    refetch: refetchUserData
  } = useUserById(userId);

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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isNewUser, setIsNewUser] = useState(false);
  const [newUserPassword, setNewUserPassword] = useState('');
  const [confirmNewUserPassword, setConfirmNewUserPassword] = useState('');
  const [showPasswordFields, setShowPasswordFields] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [profileImage, setProfileImage] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [rawColaboradores, setRawColaboradores] = useState([]);
  const [profileImageId, setProfileImageId] = useState('');

  // Image preview modal state
  const [isImagePreviewModalOpen, setIsImagePreviewModalOpen] = useState(false);

  // File input reference
  const fileInputRef = useRef(null);

  // Use the profile image hook to get the URL
  const { data: profileImageUrl } = useProfileImageUrl(profileImageId);

  // Combined loading state
  const isLoading = isLoadingStores || isLoadingFunctions || isLoadingUserData ||
    isSubmitting || isUpdating || isCreating || isUploadingImage ||
    isDeletingImage || isUpdatingPassword;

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
    setProfileImageId('');
    setNewUserPassword('');
    setConfirmNewUserPassword('');
  }, []);

  // Update form data when userData changes
  useEffect(() => {
    if (userData) {
      setFormData({
        username: userData.username || '',
        email: userData.email || '',
        fullName: userData.fullName || '',
        ativo: userData.ativo ?? true,
        profile_img: userData.profile_img || '',
        loja_padrao_id: userData.loja_padrao_id || '',
        capacidades: userData.capacidades || [],
        colaboradores: userData.colaboradores || [],
      });

      if (userData.profile_img) {
        // If it's a full URL
        if (userData.profile_img.includes('http')) {
          setImagePreview(userData.profile_img);
        } else {
          // It's a Cloudinary public ID - set it to fetch via the hook
          setProfileImageId(userData.profile_img);
        }
      }

      setRawColaboradores(userData.colaboradores || []);
    }
  }, [userData]);

  // Update image preview when profile image URL is fetched
  useEffect(() => {
    if (profileImageUrl) {
      setImagePreview(profileImageUrl);
    }
  }, [profileImageUrl]);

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
      const response = await instance.get('funcao/all');;
      const data = await response.data;
      console.log('Json Functions:', data);
      setFunctions(data);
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
        refetchUserData();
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
  }, [isOpen, userId, fetchFunctions, refetchUserData, resetForm]);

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

    const isFirstStore = userStores.length === 0;

    const newStoreFunction = {
      store_id: selectedStore,
      function_id: selectedFunction,
      storeName: store.nome || '',
      storeCode: store.codigo || '',
      functionName: func.nome || '',
      functionCode: func.codigo || '',
      isDefault: userStores.length === 0
    };

    if (isFirstStore) {
      setFormData(prev => ({
        ...prev,
        loja_padrao_id: selectedStore
      }));
    }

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

  // Handle file input click
  const handleBrowseClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  // Image upload - IMPROVED
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    console.log('Selected file:', file);

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file', errorToastObject);
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size should be less than 5MB', errorToastObject);
      return;
    }

    setProfileImage(file);
    console.log('Profile image set:', file);

    // Create a preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  // Handle image removal - IMPROVED
  const handleRemoveImage = async () => {
    if (userId && !isNewUser && formData.profile_img) {
      try {
        await deleteProfileImage(userId);
        toast.success('Profile image removed successfully');
        setImagePreview('');
        setProfileImage(null);
        setProfileImageId('');
        setFormData(prev => ({ ...prev, profile_img: '' }));
      } catch (error) {
        console.error('Error removing profile image:', error);
        toast.error('Failed to remove profile image', errorToastObject);
      }
    } else {
      // Just clear the local state for new users
      setImagePreview('');
      setProfileImage(null);
    }
  };

  // Open image preview modal
  const handleViewImage = () => {
    if (imagePreview || profileImageUrl) {
      setIsImagePreviewModalOpen(true);
    }
  };

  const checkForChanges = () => {
    if (isNewUser) return true; // Always submit for new users
    
    // Compare basic user data
    const originalData = {
      username: userData?.username || '',
      email: userData?.email || '',
      fullName: userData?.fullName || '',
      ativo: userData?.ativo ?? true,
      loja_padrao_id: userData?.loja_padrao_id || '',
    };
    
    const currentData = {
      username: formData.username,
      email: formData.email,
      fullName: formData.fullName,
      ativo: formData.ativo,
      loja_padrao_id: userStores.find(s => s.isDefault)?.store_id || '',
    };
    
    // Check if basic user data has changed
    const basicDataChanged = haveUserRecordsChanged(currentData, originalData);
    
    // Check if store assignments have changed
    const storeAssignmentsChanged = checkStoreAssignmentsChanged();
    
    return basicDataChanged || storeAssignmentsChanged;
  };
  
  // Add this helper function to check store assignments
  const checkStoreAssignmentsChanged = () => {
    if (!userData?.colaboradores) return true;
    
    // If number of stores changed
    if (userData.colaboradores.length !== userStores.length) return true;
    
    // Create a map of original store assignments
    const originalStoreMap = new Map();
    userData.colaboradores.forEach(col => {
      originalStoreMap.set(col.loja_id, {
        funcao_id: col.funcao_id,
        isDefault: col.loja_id === userData.loja_padrao_id
      });
    });
    
    // Check if any store assignment changed
    for (const store of userStores) {
      const originalStore = originalStoreMap.get(store.store_id);
      
      // If store wasn't originally assigned or function changed or default status changed
      if (!originalStore || 
          originalStore.funcao_id !== store.function_id || 
          originalStore.isDefault !== store.isDefault) {
        return true;
      }
    }
    
    return false;
  };
  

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
  
      // Validate store assignments
      if (userStores.length === 0) {
        toast.error('User must be assigned to at least one store', errorToastObject);
        setIsSubmitting(false);
        return;
      }

      if (!isNewUser) {
        const hasChanges = checkForChanges();
        const hasPasswordChanges = showPasswordFields && 
                                  passwordData.currentPassword && 
                                  passwordData.newPassword;
        const hasImageChanges = !!profileImage;
        
        // If no changes at all, inform the user and exit
        if (!hasChanges && !hasPasswordChanges && !hasImageChanges) {
          toast.info('No changes detected');
          setIsSubmitting(false);
          onClose();
          return;
        }
      }
  
      // Get default store
      const defaultStoreId = userStores.find(s => s.isDefault)?.store_id || userStores[0].store_id;
      
      let updatedUserData;
      
      // STEP 1: Handle password update for existing users FIRST
      if (!isNewUser && showPasswordFields &&
          passwordData.currentPassword &&
          passwordData.newPassword) {
  
        if (passwordData.newPassword !== passwordData.confirmPassword) {
          toast.error('New passwords do not match', errorToastObject);
          setIsSubmitting(false);
          return;
        }
  
        try {
          
          await updatePassword({
            id: userId,
            ativo:formData.ativo,
            currentPassword: passwordData.currentPassword,
            newPassword: passwordData.newPassword
          });
          toast.success('Password updated successfully');
          if (!checkForChanges() && !profileImage) {
            setIsSubmitting(false);
            onClose();
            return;
          }
          return
        } catch (passwordError) {
          console.error('Error updating password:', passwordError);
          toast.error(passwordError.response?.data?.error || 'Failed to update password', errorToastObject);
          return;
        }
      }
  
      // STEP 2: Handle user data update
      if (profileImage) {
        // Create a FormData object for image upload
        const formDataToSubmit = new FormData();
  
        // Add ID for existing users
        if (!isNewUser) {
          formDataToSubmit.append('id', userId);
        }
  
        // Add basic user data
        formDataToSubmit.append('username', formData.username);
        formDataToSubmit.append('email', formData.email);
        formDataToSubmit.append('fullName', formData.fullName);
        formDataToSubmit.append('loja_padrao_id', defaultStoreId);
        formDataToSubmit.append('ativo', Boolean(formData.ativo));
  
        // Add password for new users ONLY
        if (isNewUser) {
          formDataToSubmit.append('password', newUserPassword);
        }
  
        // Add colaboradores as JSON string
        const colaboradoresData = JSON.stringify(userStores.map(item => ({
          loja_id: item.store_id,
          funcao_id: item.function_id
        })));
        formDataToSubmit.append('colaboradores', colaboradoresData);
  
        // Add the profile image
        formDataToSubmit.append('profile_img', profileImage);
  
        // Create or update user with FormData
        if (isNewUser) {
          updatedUserData = await createColaborador(formDataToSubmit);
        } else {
          updatedUserData = await updateColaborador(formDataToSubmit);
        }
      } else {
        // No profile image, use regular JSON object
        const userData = {
          username: formData.username,
          email: formData.email,
          fullName: formData.fullName,
          loja_padrao_id: defaultStoreId,
          ativo: Boolean(formData.ativo),
          colaboradores: userStores.map(item => ({
            loja_id: item.store_id,
            funcao_id: item.function_id
          }))
        };
  
        // Add ID for existing users
        if (!isNewUser) {
          userData.id = userId;
        }
  
        // Add password for new users ONLY
        if (isNewUser) {
          userData.password = newUserPassword;
        }
  
        // Create or update user
        if (isNewUser) {
          updatedUserData = await createColaborador(userData);
        } else {
          updatedUserData = await updateColaborador(userData);
        }
      }
  
      // Call onSave with the updated user data before closing
      console.log('Updated User Data:', updatedUserData);
      if (onSave) onSave(updatedUserData);
  
      // Close modal
      onClose();
    } catch (error) {
      console.error('Error saving user:', error);
      toast.error(error.response?.data?.message || 'Failed to save user', errorToastObject);
    } finally {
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

  // Permission check
  const canEdit = isAdmin || formData.capacidades?.some(cap => cap.codigo === 'ADMIN');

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
                {userData?.colaboradores && userData.colaboradores[0]?.funcao?.nome && (
                  <span className="badge badge-sm badge-primary mb-2 text-xs mb-1">
                    {userData.colaboradores[0].funcao.nome}
                  </span>
                )}
                <div className="avatar">
                  <div className="w-16 h-16 rounded-full ring ring-primary ring-offset-base-100 ring-offset-2 relative group">
                    <img
                      src={imagePreview || formData.profile_img || avatar}
                      alt="Profile"
                      className="object-cover"
                    />
                    {(imagePreview || formData.profile_img) && (
                      <div
                        className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-full cursor-pointer"
                        onClick={handleViewImage}
                      >
                        <FaEye className="text-white w-6 h-6" />
                      </div>
                    )}
                  </div>
                </div>

                {isEditing && (
                  <div className="form-control mt-1 w-full">
                    <label className="label py-0">
                      <span className="label-text text-xs">Profile Picture</span>
                    </label>
                    <div className="flex gap-2 items-center">
                      {/* Hidden file input */}
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleImageChange}
                        accept="image/*"
                        className="hidden"
                      />

                      {/* Custom upload button */}
                      <button
                        type="button"
                        onClick={handleBrowseClick}
                        className="btn btn-outline btn-xs"
                      >
                        <FaFileUpload className="mr-1 text-xs" /> Choose File
                      </button>

                      {/* View button - only show if there's an image */}
                      {(imagePreview || formData.profile_img) && (
                        <button
                          type="button"
                          onClick={handleViewImage}
                          className="btn btn-outline btn-info btn-xs"
                        >
                          <FaEye className="mr-1 text-xs" /> View
                        </button>
                      )}

                      {/* Remove button - only show if there's an image */}
                      {(imagePreview || formData.profile_img) && (
                        <button
                          type="button"
                          onClick={handleRemoveImage}
                          className="btn btn-outline btn-error btn-xs"
                        >
                          <FaTrash className="text-xs" />
                        </button>
                      )}
                    </div>

                    {/* Show selected file name */}
                    {profileImage && (
                      <div className="mt-1 text-xs">
                        Selected: {profileImage.name.length > 20
                          ? profileImage.name.substring(0, 20) + '...'
                          : profileImage.name}
                      </div>
                    )}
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
                        refetchUserData();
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
                        refetchUserData();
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
            refetchUserData();
            setIsAuthModalOpen(false);
          }}
        />
      )}

      {/* Image Preview Modal */}
      {isImagePreviewModalOpen && (
        <ComprovanteModal
          isOpen={isImagePreviewModalOpen}
          onClose={() => setIsImagePreviewModalOpen(false)}
          imageUrl={imagePreview || profileImageUrl}
          isLoading={false}
          title="Profile Image"
        />
      )}
    </div>
  );
}
