import { useState, useEffect } from 'react';
import { instance } from '../../services/axios';
//import { useGet } from '../../hooks/customApiQuery';
import Loading from '../../components/Loading';
import CapacidadesCard from '../../components/CapacidadesCard';
import AuthorizationModal from '../../components/modal/AuthorizationModal';

export default function CapacidadesHandle() {

    const [authTypes, setAuthTypes] = useState([]);
    const [initialUserAuths, setInitialUserAuths] = useState(new Set());
    const [changes, setChanges] = useState({ toAdd: [], toRemove: [] });
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        setIsLoading(true);
        fetchData();
    }, []);

    const handleAuthChange = (id, isChecked) => {
        setChanges(prev => {
            const newChanges = {
                toAdd: [...prev.toAdd],
                toRemove: [...prev.toRemove]
            };

            const wasInitiallyAuthorized = initialUserAuths.some(auth => auth.id === id);

            if (isChecked) {
                // If turning on and was initially authorized, remove from toRemove
                if (wasInitiallyAuthorized) {
                    const removeIndex = newChanges.toRemove.indexOf(id);
                    if (removeIndex > -1) {
                        newChanges.toRemove.splice(removeIndex, 1);
                    }
                } else {
                    // If not initially authorized, add to toAdd
                    newChanges.toAdd.push(id);
                }
            } else {
                // If turning off
                if (wasInitiallyAuthorized) {
                    // If initially authorized, add to toRemove
                    newChanges.toRemove.push(id);
                } else {
                    // If not initially authorized, remove from toAdd
                    const addIndex = newChanges.toAdd.indexOf(id);
                    if (addIndex > -1) {
                        newChanges.toAdd.splice(addIndex, 1);
                    }
                }
            }
            console.log('Changes:', newChanges);
            return newChanges;
        });
    };



    const handleSubmit = async () => {
        console.log('Submitting changes:', changes);
        handleOpenModal('d60113f0-79b8-446a-854c-60d66810c5d1')
        /*    const toAdd = [];
           const toRemove = [];
           
           Object.entries(toggledAuths).forEach(([code, isSelected]) => {
             const wasInitiallySelected = userAuthorizations.some(auth => auth.codigo === code);
             if (isSelected && !wasInitiallySelected) toAdd.push(code);
             if (!isSelected && wasInitiallySelected) toRemove.push(code);
           }); */
    }

    const fetchData = async () => {
        const [typesResponse, userAuthsResponse] = await Promise.all([
            instance.get('tipo-capacidade/all'),
            instance.get('user/current')
        ]);
        //console.log('User Auths Response:', userAuthsResponse.data);
        setAuthTypes(typesResponse.data);
        setInitialUserAuths(userAuthsResponse?.data?.capacidades || []);
        setIsLoading(false);
    };

    
  const [selectedUserId, setSelectedUserId] = useState(null); 
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleOpenModal = (id) => {
    setSelectedUserId(id);
    setIsModalOpen(true);
  };

    return (
        <>
            {isLoading === true && (
                <Loading />
            )
            }
            <div className="container mx-auto px-4 py-6">
                <h1 className="text-2xl font-bold mb-6">Gerenciar Autorizações</h1>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {authTypes.map(type => (
                        <CapacidadesCard
                            key={type.id}
                            authType={type}
                            initialUserAuths={initialUserAuths}
                            onAuthChange={handleAuthChange}
                            currentUserIsAdmin={initialUserAuths.some(auth => auth.codigo === 'ADMIN')}
                        />
                    ))}
                </div>

                <div className="fixed bottom-4 right-4">
                    <button
                        className="btn btn-primary"
                        onClick={handleSubmit}
                    >
                        Salvar Alterações
                    </button>
                </div>
            </div>
            <AuthorizationModal 
                userId={selectedUserId}
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
            />
        </>
    );
}