import { useState, useEffect } from 'react';
import { instance } from '../../services/axios';
import CapacidadesCard from '../CapacidadesCard';
import avatar from '../../assets/avatar.jpg';

export default function AuthorizationModal({ userId, isOpen, onClose }) {
    const [authTypes, setAuthTypes] = useState([]);
    const [initialUserAuths, setInitialUserAuths] = useState([]);
    const [changes, setChanges] = useState({ toAdd: [], toRemove: [] });
    const [userData, setUserData] = useState({ name: '', email: '', image: '' });
    let userImg;
    
    const fetchData = async (id) => {
        //console.log('Fetching data for user ID:', id);
        const [typesResponse, userAuthsResponse] = await Promise.all([
            instance.get('tipo-capacidade/all'),
            instance.post('user/profile/id', {id}),
        ]);

        setAuthTypes(typesResponse?.data);
        setInitialUserAuths(userAuthsResponse.data?.capacidades || []);
        setUserData(userAuthsResponse.data);
        console.log('User Data:', userAuthsResponse.data);
        (userAuthsResponse?.profileImg) ? (userImg = userAuthsResponse?.profileImg) : (userImg = avatar);  
    };

    

    useEffect(() => {
        if (isOpen && userId) {
            fetchData(userId);
        }
    }, [isOpen, userId]);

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
                    newChanges.toAdd.push(id);
                }
            } else {
                if (wasInitiallyAuthorized) {
                    newChanges.toRemove.push(id);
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
        await instance.post(`/user/${userId}/authorizations/update`, changes);
        onClose();
    };
    const isAdmin = initialUserAuths.some(auth => auth.codigo === 'ADMIN');
    

    return (
        <dialog className={`modal ${isOpen ? 'modal-open' : ''}`}>
            <div className="modal-box w-11/12 max-w-5xl h-[85vh] flex flex-col">
                <div className="flex items-center gap-4 p-4 bg-base-200 rounded-lg">
                    <img
                        src={!userImg ? avatar : userImg}
                        alt={userData.nome}
                        className="w-16 h-16 rounded-full object-cover border-2 border-primary"
                    />
                    <div className="flex-grow">
                        <h3 className="font-bold text-lg">{userData.username}</h3>
                        <p className="text-sm opacity-70">{userData.email}</p>
                    </div>
                    {isAdmin && (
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
                            />
                        ))}
                    </div>
                </div>

                <div className="modal-action mt-4 border-t pt-4">
                    <button
                        className="btn btn-ghost"
                        onClick={onClose}
                    >
                        Cancel
                    </button>
                    <button
                        className="btn btn-primary"
                        onClick={handleSubmit}
                        disabled={!changes.toAdd.length && !changes.toRemove.length}
                    >
                        Save Changes
                    </button>
                </div>
            </div>
            <form method="dialog" className="modal-backdrop">
                <button onClick={onClose}>close</button>
            </form>
        </dialog>
    );
}