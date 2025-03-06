import { useEffect, useState } from "react";
import { instance } from "../../services/axios";

export default function UserProfileModal({ userId, isOpen, onClose, onSave }) {
    console.log('UserModal - userId:', userId);
    const [userData, setUserData] = useState(null);
    const [loading, setLoading] = useState(true);
  
    useEffect(() => {
      if (isOpen && userId) {
        fetchUserData();
      }
    }, [userId, isOpen]);
  
    const fetchUserData = async () => {
      try {
        setLoading(true);
        const { data } = await instance.post('user/profile/id/', { id:userId });
        setUserData(data);
        console.log('Modal Fetched user data:', data);
      } catch (error) {
        console.error('Error fetching user:', error);
      } finally {
        setLoading(false);
      }
    };
  
    const handleSubmit = async (e) => {
      e.preventDefault();
      await onSave(userData);
      onClose();
    };
  
    if (!isOpen) return null;
  
    return (
      <div className="modal modal-open">
        <div className="modal-box max-w-2xl">
          <h3 className="font-bold text-lg mb-4">
            {userId ? 'Edit User' : 'User Details'}
          </h3>
          
          {loading ? (
            <div className="flex justify-center">
              <span className="loading loading-spinner loading-lg text-primary"></span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="form-control w-full">
                <label className="label">
                  <span className="label-text">Username</span>
                </label>
                <input
                  type="text"
                  className="input input-bordered w-full"
                  value={userData?.username || ''}
                  onChange={(e) => setUserData({...userData, username: e.target.value})}
                />
              </div>
              
              <div className="modal-action">
                <button type="submit" className="btn btn-primary">Save</button>
                <button type="button" className="btn" onClick={onClose}>Close</button>
              </div>
            </form>
          )}
        </div>
        <div className="modal-backdrop bg-neutral/80" onClick={onClose}>
          <button className="cursor-default">close</button>
        </div>
      </div>
    );
  }