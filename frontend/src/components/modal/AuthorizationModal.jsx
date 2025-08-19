import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { instance } from '../../services/axios';
import { toast } from 'react-toastify';
import { errorToastObject, successToastObject } from '../../utils/toastObject';
import Loading from '../../components/Loading';
import CapacidadesCard from '../../components/CapacidadesCard';
import ProfileImage from '../common/ProfileImage';
import { useQueryClient } from '@tanstack/react-query';

export default function AuthorizationModal({ 
  userId, 
  isOpen, 
  onClose, 
  onSave,
  // New props to receive data from parent
  userData = { username: '', email: '', profile_img: '' },
  userCapacidades = [],
  isCurrentUserAdmin = false
}) {
  const queryClient = useQueryClient();
  const [authTypes, setAuthTypes] = useState([]);
  const [initialUserAuths, setInitialUserAuths] = useState([]);
  const [changes, setChanges] = useState({ toAdd: [], toRemove: [] });
  const [isLoading, setIsLoading] = useState(false);

  // Derived state for checking if user has admin capacidade
  const hasCapacidadeAdmin = useMemo(() =>
    initialUserAuths.some(auth => auth?.codigo === 'ADMIN'),
    [initialUserAuths]
  );

  // Use useCallback to memoize the fetchData function
  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      // Only fetch auth types - we already have user data and admin status
      const typesResponse = await instance.get('/tipo-capacidade/all');
      
      setAuthTypes(typesResponse?.data || []);
      setInitialUserAuths(userCapacidades);
      
      // Reset changes when fetching new data
      setChanges({ toAdd: [], toRemove: [] });
    } catch (error) {
      console.error('Error fetching authorization data:', error);
      toast.error('Failed to load authorization data', errorToastObject);
    } finally {
      setIsLoading(false);
    }
  }, [userCapacidades]); // Include userCapacidades as a dependency

  useEffect(() => {
    if (isOpen && userId) {
      fetchData();
    }
  }, [isOpen, userId, fetchData]); // Now fetchData is included in the dependency array

  useEffect(() => {
    if (!isOpen) {
      // Reset states when modal closes
      setInitialUserAuths([]);
      setAuthTypes([]);
      setChanges({ toAdd: [], toRemove: [] });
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
      
      await instance.put('user/update/id', requestData);
      
      // Invalidate related queries to ensure fresh data
      queryClient.invalidateQueries({ queryKey: ['user', userId] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      
      toast.success('User authorizations updated successfully', successToastObject);
      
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
            <ProfileImage
              publicId={userData.profile_img}
              size="w-16 h-16"
              className="border-2 border-primary"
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
