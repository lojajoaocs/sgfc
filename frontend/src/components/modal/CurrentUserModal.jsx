import { useState, useEffect } from 'react';
import { instance } from '../../services/axios';
import { FaGoogle, FaMicrosoft, FaUserCircle, FaTimes } from 'react-icons/fa';
import { FiUpload, FiEdit2, FiSave, FiX, FiEye } from 'react-icons/fi';
import avatar from "../../assets/avatar.jpg";
import { toast } from 'react-toastify';
import { errorToastObject } from '../../utils/toastObject';

export default function CurrentUserModal({ isOpen, onClose, userData }) {
  const [isEditing, setIsEditing] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  let userImg = userData.profile_img || avatar;

  const [formData, setFormData] = useState({
    username: '',
    fullName: '',
    email: '',
    profile_img: '',
    display_name: '',
  });

  useEffect(() => {
    if (userData) {
      //console.log('Current User Modal User Data:', userData);
      setFormData({
        username: userData.username || '',
        fullName: userData.fullName || '',
        email: userData.email || '',
        profile_img: userData.profile_img || '',
        display_name: userData.display_name || '',
      });
      setPreviewUrl(userData.profile_img || '');
    }
  }, [userData]);

  const checkChanges = (newData) => {
    return JSON.stringify(newData) !== JSON.stringify({
      username: userData.username,
      fullName: userData.fullName,
      email: userData.email,
      profile_img: userData.profile_img,
      display_name: userData.display_name,
    });
  };

  const handleInputChange = (e) => {
    const newFormData = {
      ...formData,
      [e.target.name]: e.target.value
    };
    setFormData(newFormData);
    setHasChanges(checkChanges(newFormData));
  };

  /* const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result);
        setShowPreview(true);
      };
      reader.readAsDataURL(file);
    }
  }; */

  const confirmImageUrl = () => {
    const newFormData = { ...formData, profile_img: previewUrl };
    setFormData(newFormData);
    setHasChanges(checkChanges(newFormData));
    setShowPreview(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!hasChanges) return;

    try {
        const formDataWithId = {
          id: userData.id,
          ...formData
        };
        await instance.put('user/update/id', formDataWithId);
        setIsEditing(false);
       
        toast.success('User updated successfully',{
          position: "top-center",
          autoClose: 4000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
          progress: undefined,
          className: "bg-green-500 text-white py-2 px-4 rounded-full",
          icon: "success",
          
        });
        onClose();
    } catch (error) {
        console.error('Error updating user:', error);
        toast.error(error.response.data.message,errorToastObject);
    }
  };

  return (
    <dialog className={`modal ${isOpen ? 'modal-open' : ''}`}>
      <div className="modal-box w-11/12 max-w-2xl bg-base-200">
        <button 
          onClick={onClose}
          className="absolute top-2 right-2 btn btn-sm btn-circle"
          aria-label="Close modal"
        >
          <FaTimes className="w-4 h-4" />
        </button>
        <div className="flex flex-col items-center mb-8">
          <div className="avatar online mb-4">
            <div className="w-28 h-28 rounded-full ring ring-primary ring-offset-2 ring-offset-base-100">
              <img
                src={!userImg ? avatar : userImg}
                alt="Profile"
                className="object-cover"
                onError={(e) => {
                  e.target.src = '/default-avatar.png';
                  e.target.onerror = null;
                }}
              />
            </div>
          </div>

          <div className="form-control w-full max-w-xs relative">
            <label className="label">
              <span className="label-text font-medium">Profile Image URL</span>
            </label>
            <div className="join w-full">
              <input
                type="url"
                name="profile_img"
                placeholder="Image URL"
                className="join-item input input-bordered input-sm w-full"
                value={previewUrl}
                onChange={(e) => setPreviewUrl(e.target.value)}
                disabled={!isEditing}
              />
              <button
                type="button"
                className="join-item btn btn-square btn-sm"
                disabled={!isEditing || !previewUrl}
                onClick={() => setShowPreview(true)}
              >
                <FiEye className="w-4 h-4" />
              </button>
            </div>

            {showPreview && previewUrl && (
              <div className="absolute top-full mt-2 p-2 bg-base-300 rounded-lg shadow-lg z-50">
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="w-32 h-32 object-cover rounded-lg mb-2"
                  onError={(e) => e.target.src = '/default-avatar.png'}
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    className="btn btn-xs btn-ghost"
                    onClick={() => setShowPreview(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn-xs btn-primary"
                    onClick={confirmImageUrl}
                  >
                    Use Image
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="form-control w-full">
              <label className="label">
                <span className="label-text font-medium">Username</span>
              </label>
              <input
                type="text"
                name="username"
                className="input input-bordered w-full"
                value={formData.username}
                onChange={handleInputChange}
                disabled={!isEditing}
                required
              />
            </div>

            <div className="form-control w-full">
              <label className="label">
                <span className="label-text font-medium">Display Name</span>
              </label>
              <input
                type="text"
                name="display_name"
                className="input input-bordered w-full"
                value={formData.display_name}
                onChange={handleInputChange}
                disabled={!isEditing}
              />
            </div>
          </div>

          <div className="form-control w-full">
            <label className="label">
              <span className="label-text font-medium">Full Name</span>
            </label>
            <input
              type="text"
              name="fullName"
              className="input input-bordered w-full"
              value={formData.fullName}
              onChange={handleInputChange}
              disabled={!isEditing}
            />
          </div>

          <div className="form-control w-full">
            <label className="label">
              <span className="label-text font-medium">Email</span>
            </label>
            <input
              type="email"
              name="email"
              className="input input-bordered w-full"
              value={formData.email}
              onChange={handleInputChange}
              disabled={!isEditing}
              required
            />
          </div>

          <div className="divider"></div>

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
              <button type="button" className="join-item btn" onClick={onClose}>
                Close
              </button>
              {!isEditing ? (
                <button
                  type="button"
                  className="join-item btn btn-primary"
                  onClick={() => setIsEditing(true)}
                >
                  <FiEdit2 className="w-4 h-4 mr-2" /> Edit
                </button>
              ) : (
                <button
                  type="submit"
                  className="join-item btn btn-primary"
                  disabled={!hasChanges}
                >
                  <FiSave className="w-4 h-4 mr-2" /> Save Changes
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button onClick={onClose}>close</button>
      </form>
    </dialog>
  );
};
