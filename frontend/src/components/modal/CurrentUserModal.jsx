import { useState, useEffect, useRef } from 'react';
import { FaGoogle, FaMicrosoft, FaTimes, FaTrash } from 'react-icons/fa';
import { FiUpload, FiEdit2, FiSave, FiEye } from 'react-icons/fi';
import avatar from "../../assets/avatar.jpg";
import { toast } from 'react-toastify';
import { errorToastObject, successToastObject } from '../../utils/toastObject';
import useUsuarios from '../../hooks/useUsuarios';
import ComprovanteModal from './ComprovanteModal';
import { haveUserRecordsChanged } from '../../utils/recordComparison';

export default function CurrentUserModal({ isOpen, onClose, userData, onSave }) {
  // Get user hooks
  const {
    updateColaborador,
    useProfileImageUrl,
    updateDefaultLoja,
    updatePassword,
    isUpdating,
    isUpdatingDefaultLoja,
    isUpdatingPassword
  } = useUsuarios();

  const [isEditing, setIsEditing] = useState(false);
  const [profileImage, setProfileImage] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [profileImageId, setProfileImageId] = useState('');
  const [hasChanges, setHasChanges] = useState(false);
  const [isImagePreviewModalOpen, setIsImagePreviewModalOpen] = useState(false);
  const [userStores, setUserStores] = useState([]);
  const [showPasswordFields, setShowPasswordFields] = useState(false);
  //const [isUploadingImage, setIsUploadingImage] = useState(false);

  // Password state
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  // File input reference
  const fileInputRef = useRef(null);

  // Use the profile image hook to get the URL
  const { data: profileImageUrl } = useProfileImageUrl(profileImageId);

  // Combined loading state
  const isLoading = isUpdating || isUpdatingDefaultLoja || isUpdatingPassword;

  const [formData, setFormData] = useState({
    id: '',
    username: '',
    fullName: '',
    email: '',
    profile_img: '',
    display_name: '',
    loja_padrao_id: '',
  });

  useEffect(() => {
    if (userData) {
      setFormData({
        id: userData.id || '',
        username: userData.username || '',
        fullName: userData.fullName || '',
        email: userData.email || '',
        profile_img: userData.profile_img || '',
        display_name: userData.display_name || '',
        loja_padrao_id: userData.loja_padrao_id || '',
      });

      if (userData.profile_img) {
        // If it's a full URL
        if (userData.profile_img.includes('http')) {
          setImagePreview(userData.profile_img);
        } else {
          // It's a Cloudinary public ID - set it to fetch via the hook
          setProfileImageId(userData.profile_img);
        }
      } else {
        setImagePreview('');
        setProfileImageId('');
      }

      // Transform store data if available
      if (userData.colaboradores && userData.colaboradores.length > 0) {
        const transformedStores = userData.colaboradores.map(col => {
          const loja = col.loja || {};
          const funcao = col.funcao || {};

          return {
            store_id: col.loja_id,
            function_id: col.funcao_id,
            storeName: loja.nome || '',
            storeCode: loja.codigo || '',
            functionName: funcao.nome || '',
            functionCode: funcao.codigo || '',
            isDefault: col.loja_id === userData.loja_padrao_id
          };
        });

        setUserStores(transformedStores);
      }
    }
  }, [userData]);

  // Update image preview when profile image URL is fetched
  useEffect(() => {
    if (profileImageUrl) {
      setImagePreview(profileImageUrl);
    }
  }, [profileImageUrl]);

  // Reset password fields when editing mode changes
  useEffect(() => {
    if (!isEditing) {
      setShowPasswordFields(false);
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
    }
  }, [isEditing]);

  const checkChanges = (newData) => {
    const originalData = {
      id: userData.id,
      username: userData.username,
      fullName: userData.fullName,
      email: userData.email,
      display_name: userData.display_name,
      loja_padrao_id: userData.loja_padrao_id,
    };

    return haveUserRecordsChanged(newData, originalData);
  };

  const handleInputChange = (e) => {
    const newFormData = {
      ...formData,
      [e.target.name]: e.target.value
    };
    setFormData(newFormData);
    setHasChanges(checkChanges(newFormData));
  };

  // Password field changes
  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Handle file input click
  const handleBrowseClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  // Image upload with validation
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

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

    // Create a preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  // Handle image removal - following the same pattern as RegistroDespesaModal
  const handleRemoveImage = () => {
    setProfileImage(null);
    setImagePreview('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Open image preview modal
  const handleViewImage = () => {
    if (imagePreview || profileImageUrl) {
      setIsImagePreviewModalOpen(true);
    }
  };

  // Set default store
  const handleSetDefaultStore = async (storeId) => {
    try {
      await updateDefaultLoja({
        user_id: userData.id,
        loja_id: storeId
      });

      // Update local state
      setFormData(prev => ({
        ...prev,
        loja_padrao_id: storeId
      }));

      // Update store list
      setUserStores(prev =>
        prev.map(item => ({
          ...item,
          isDefault: item.store_id === storeId
        }))
      );

      toast.success('Default store updated successfully', successToastObject);
    } catch (error) {
      console.error('Error updating default store:', error);
      toast.error('Failed to update default store', errorToastObject);
    }
  };
  const handleSubmit = async (e) => {

    e.preventDefault();

    const hasUserInfoChanges = checkChanges(formData);
    if (!hasUserInfoChanges && !profileImage && !showPasswordFields) {
      toast.info('No changes to save');
      return;
    }

    let updatedUserData = { ...userData };

    try {

      if (hasUserInfoChanges || profileImage) {
        // Create a FormData object for the user update
        const formDataToSubmit = new FormData();

        // Add basic user info
        formDataToSubmit.append('id', userData.id);
        formDataToSubmit.append('username', formData.username);
        formDataToSubmit.append('fullName', formData.fullName);
        formDataToSubmit.append('email', formData.email);
        formDataToSubmit.append('display_name', formData.display_name);

        // Add profile image if changed
        if (profileImage) {
          formDataToSubmit.append('profile_img', profileImage);
        }

        // Update user info
        updatedUserData = await updateColaborador(formDataToSubmit);
        toast.success('User information updated successfully', successToastObject);
      }

      // Handle password update if needed
      if (showPasswordFields &&
        passwordData.currentPassword &&
        passwordData.newPassword) {

        if (passwordData.newPassword !== passwordData.confirmPassword) {
          toast.error('New passwords do not match', errorToastObject);
          return;
        }

        try {
          await updatePassword({
            id: userData.id,
            currentPassword: passwordData.currentPassword,
            newPassword: passwordData.newPassword
          });
          toast.success('Password updated successfully', successToastObject);
        } catch (passwordError) {
          console.error('Error updating password:', passwordError);
          toast.error(passwordError.response?.data?.message || 'Failed to update password', errorToastObject);
          return;
        }
      }

      setIsEditing(false);

      // Call onSave before closing the modal
      // Use updatedUserData directly, not updatedUserData.data
      if (onSave) onSave(updatedUserData);

      onClose();
    } catch (error) {
      console.error('Error updating user:', error);
      toast.error(error.response?.data?.message || 'Failed to update user', errorToastObject);
    }
  };


  return (
    <dialog className={`modal ${isOpen ? 'modal-open' : ''}`}>
      <div className="modal-box w-11/12 max-w-2xl bg-base-200">
        <button
          onClick={onClose}
          className="absolute top-2 right-2 btn btn-sm btn-circle"
          aria-label="Close modal"
          disabled={isLoading}
        >
          <FaTimes className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex justify-between items-center mb-4 border-b pb-2">
          <h3 className="font-bold text-lg">User Profile</h3>

          {!isEditing ? (
            <button
              type="button"
              className="btn btn-primary btn-xs"
              onClick={() => setIsEditing(true)}
              disabled={isLoading}
            >
              <FiEdit2 className="mr-1" /> Edit
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              onClick={() => setIsEditing(false)}
              disabled={isLoading}
            >
              Cancel
            </button>
          )}
        </div>

        {/* Profile Image */}
        <div className="flex flex-col items-center mb-4">
          {userData?.colaboradores && userData.colaboradores[0]?.funcao?.nome && (
            <span className="badge badge-sm badge-primary mb-2 text-xs mb-1">
              {userData.colaboradores[0].funcao.nome}
            </span>
          )}
          <div className="avatar mb-2">
            <div className="w-16 h-16 rounded-full ring ring-primary ring-offset-base-100 ring-offset-2 relative group">
              <img
                src={imagePreview || profileImageUrl || avatar}
                alt="Profile"
                className="object-cover"
                onError={(e) => {
                  e.target.src = '/default-avatar.png';
                  e.target.onerror = null;
                }}
              />
              {(imagePreview || profileImageUrl) && (
                <div
                  className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-full cursor-pointer"
                  onClick={handleViewImage}
                >
                  <FiEye className="text-white w-4 h-4" />
                </div>
              )}
            </div>
          </div>

          {isEditing && (
            <div className="form-control mt-1 w-full max-w-xs">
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
                  disabled={isLoading}
                >
                  <FiUpload className="mr-1 text-xs" /> Choose File
                </button>

                {/* View button - only show if there's an image */}
                {(imagePreview || profileImageUrl) && (
                  <button
                    type="button"
                    onClick={handleViewImage}
                    className="btn btn-outline btn-info btn-xs"
                    disabled={isLoading}
                  >
                    <FiEye className="mr-1 text-xs" /> View
                  </button>
                )}

                {/* Remove button - only show if there's an image */}
                {(imagePreview || profileImageUrl) && (
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="btn btn-outline btn-error btn-xs"
                    disabled={isLoading}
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

        <form onSubmit={handleSubmit} className="space-y-3">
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
                value={formData.username}
                onChange={handleInputChange}
                disabled={!isEditing || isLoading}
                required
              />
            </div>

            <div className="form-control">
              <label className="label py-0">
                <span className="label-text text-xs">Display Name</span>
              </label>
              <input
                type="text"
                name="display_name"
                className="input input-bordered input-sm w-full"
                value={formData.display_name}
                onChange={handleInputChange}
                disabled={!isEditing || isLoading}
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
              value={formData.fullName}
              onChange={handleInputChange}
              disabled={!isEditing || isLoading}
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
              value={formData.email}
              onChange={handleInputChange}
              disabled={!isEditing || isLoading}
              required
            />
          </div>

          {/* Password change option */}
          {isEditing && (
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

          {/* Store Assignments Section - Read Only with Default Store Selection */}
          {userStores.length > 0 && (
            <div className="form-control mt-2">
              <h3 className="text-sm font-semibold mb-1">Store Assignments</h3>

              <div className="overflow-x-auto mb-2">
                <table className="table table-xs w-full">
                  <thead>
                    <tr>
                      <th>Store</th>
                      <th>Function</th>
                      <th>Default</th>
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
                            disabled={isLoading || userStores.length === 1}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="divider mt-2"></div>

          <div className="modal-action flex justify-between items-center">
            <div className="flex gap-2">
              {userData?.google_id && (
                <div className="tooltip" data-tip="Connected with Google">
                  <div className="badge badge-neutral gap-1">
                    <FaGoogle className="w-4 h-4" />
                  </div>
                </div>
              )}
              {userData?.microsoft_id && (
                <div className="tooltip" data-tip="Connected with Microsoft">
                  <div className="badge badge-neutral gap-1">
                    <FaMicrosoft className="w-4 h-4" />
                  </div>
                </div>
              )}
            </div>

            <div className="join">
              <button
                type="button"
                className="join-item btn btn-sm"
                onClick={onClose}
                disabled={isLoading}
              >
                Close
              </button>
              {isEditing && (
                <button
                  type="submit"
                  className="join-item btn btn-primary btn-sm"
                  disabled={(!hasChanges && !profileImage && !showPasswordFields) || isLoading}
                >
                  {isLoading ? (
                    <span className="loading loading-spinner loading-xs"></span>
                  ) : (
                    <>
                      <FiSave className="w-4 h-4 mr-2" /> Save Changes
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>

      <form method="dialog" className="modal-backdrop">
        <button onClick={onClose}>close</button>
      </form>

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
    </dialog>
  );
}

