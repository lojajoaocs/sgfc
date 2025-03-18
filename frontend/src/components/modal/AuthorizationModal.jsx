import React, { useState, useEffect, useMemo } from 'react';
import { instance } from '../../services/axios';
import { toast } from 'react-toastify';
import { errorToastObject } from '../../utils/toastObject';
import Loading from '../../components/Loading';
import CapacidadesCard from '../../components/CapacidadesCard';
import avatar from '../../assets/avatar.jpg';

export default function AuthorizationModal({ userId, isOpen, onClose, onSave }) {
  const [authTypes, setAuthTypes] = useState([]);
  const [initialUserAuths, setInitialUserAuths] = useState([]);
  const [changes, setChanges] = useState({ toAdd: [], toRemove: [] });
  const [userData, setUserData] = useState({ username: '', email: '', profile_img: '' });
  const [isLoading, setIsLoading] = useState(false);
  const [isCurrentUserAdmin, setIsCurrentUserAdmin] = useState(false);
  
  // Derived state for checking if user has admin capacidade
  const hasCapacidadeAdmin = useMemo(() => 
    initialUserAuths.some(auth => auth?.codigo === 'ADMIN'),
    [initialUserAuths]
  );
  
  const fetchData = async (id) => {
    setIsLoading(true);
    try {
      const [typesResponse, userAuthsResponse, adminResponse] = await Promise.all([
        instance.get('/tipo-capacidade/all'),
        instance.post('/user/profile/id', {id}),
        instance.get('/user/current/isAdmin'),
      ]);
      
      const userCapacidades = userAuthsResponse.data?.capacidades || [];
      
      setAuthTypes(typesResponse?.data || []);
      setInitialUserAuths(userCapacidades);
      setUserData(userAuthsResponse.data || {});
      setIsCurrentUserAdmin(adminResponse.data?.isAdmin || false);
      
      // Reset changes when fetching new data
      setChanges({ toAdd: [], toRemove: [] });
    } catch (error) {
      console.error('Error fetching authorization data:', error);
      toast.error('Failed to load authorization data', errorToastObject);
    } finally {
      setIsLoading(false);
    }
  };
  
  useEffect(() => {
    if (isOpen && userId) {
      fetchData(userId);
    }
  }, [isOpen, userId]);

  useEffect(() => {
    if (!isOpen) {
      // Reset states when modal closes
      setInitialUserAuths([]);
      setAuthTypes([]);
      setChanges({ toAdd: [], toRemove: [] });
      setUserData({ username: '', email: '', profile_img: '' });
    }
  }, [isOpen]);
  
  const handleAuthChange = (id, isChecked) => {
    setChanges(prev => {
      const newChanges = {
        toAdd: [...prev.toAdd],
        toRemove: [...prev.toRemove]
      };
      
      const wasInitiallyAuthorized = initialUserAuths.some(auth => auth.id === id);
      
      if (isChecked) {
        if (wasInitiallyAuthorized) {
          const removeIndex = newChanges.toRemove.indexOf(id);
          if (removeIndex > -1) {
            newChanges.toRemove.splice(removeIndex, 1);
          }
        } else {
          if (!newChanges.toAdd.includes(id)) {
            newChanges.toAdd.push(id);
          }
        }
      } else {
        if (wasInitiallyAuthorized) {
          if (!newChanges.toRemove.includes(id)) {
            newChanges.toRemove.push(id);
          }
        } else {
          const addIndex = newChanges.toAdd.indexOf(id);
          if (addIndex > -1) {
            newChanges.toAdd.splice(addIndex, 1);
          }
        }
      }
      console.log(newChanges);
      return newChanges;
    });
  };
  
  const handleSubmit = async () => {
    setIsLoading(true);
    try {
      // Check if there are changes to save
      if (changes.toAdd.length === 0 && changes.toRemove.length === 0) {
        toast.info('No changes to save');
        onClose();
        return;
      }

      const requestData = {
        id: userId,
        capacidadesAdd: changes.toAdd,
        capacidadesRemove: changes.toRemove
      };
      
      await instance.put('user/update/id',requestData);
      toast.success('User authorizations updated successfully');
      
      if (onSave) {
        onSave();
      }
      
      onClose();
    } catch (error) {
      console.error('Error updating authorizations:', error);
      toast.error(
        error.response?.data?.message || 'Failed to update authorizations',
        errorToastObject
      );
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      onClose();
    }
  };
  
  const userImg = userData.profile_img || avatar;
  
  return (
    <>
      {isLoading && <Loading />}
      <dialog 
        className={`modal ${isOpen ? 'modal-open' : ''}`}
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        onKeyDown={handleKeyDown}
      >
        <div className="modal-box w-11/12 max-w-5xl h-[85vh] flex flex-col">
          <div className="flex items-center gap-4 p-4 bg-base-200 rounded-lg">
            <img
              src={userImg}
              alt={userData.fullName || userData.username || 'User'}
              className="w-16 h-16 rounded-full object-cover border-2 border-primary"
            />
            <div className="flex-grow">
              <h3 id="auth-modal-title" className="font-bold text-lg">
                {userData.fullName || userData.username}
              </h3>
              <p className="text-sm opacity-70">{userData.email}</p>
            </div>
            {hasCapacidadeAdmin && (
              <span className="badge badge-primary">Administrator</span>
            )}
          </div>

          <div className="flex-grow overflow-auto mt-4 px-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {authTypes.map(type => (
                <CapacidadesCard
                  key={type.id}
                  authType={type}
                  initialUserAuths={initialUserAuths}
                  onAuthChange={handleAuthChange}
                  currentUserIsAdmin={isCurrentUserAdmin}
                  isLoading={isLoading}
                />
              ))}
            </div>
          </div>

          <div className="modal-action mt-4 border-t pt-4">
            <button
              className="btn btn-ghost"
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={!changes.toAdd.length && !changes.toRemove.length}
              type="button"
            >
              Save Changes
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop">
          <button onClick={onClose}>close</button>
        </form>
      </dialog>
    </>
  );
}
