import { useEffect, useState } from "react";

export default function CapacidadesCard({ authType, initialUserAuths, onAuthChange }) {
    const [toggleStates, setToggleStates] = useState({});
  
    const isAdmin = initialUserAuths.some(auth => auth.codigo === 'ADMIN');
    
    const hasTypePermission = authType.capacidades.some(auth => 
      initialUserAuths.some(userAuth => userAuth.codigo === auth.codigo)
    );
    
    const canInteract = isAdmin || hasTypePermission;
  
    useEffect(() => {
      const initial = {};
      authType.capacidades.forEach(auth => {
        initial[auth.codigo] = initialUserAuths.some(userAuth => userAuth.codigo === auth.codigo);
      });
      setToggleStates(initial);
    }, [authType, initialUserAuths]);
  
    const handleToggle = (auth, isChecked) => {
      if (!canInteract) return;
      setToggleStates(prev => ({
        ...prev,
        [auth.codigo]: isChecked
      }));
      onAuthChange(auth.id, isChecked);
    };
  
    return (
        <div className={`card bg-base-100 shadow-sm ${!canInteract ? 'opacity-60' : ''}`}>
        <div className="card-body p-3">
          <div className="flex items-center justify-between mb-2">
            <h2 className="card-title text-base">{authType.descricao}</h2>
          </div>
          
          <div className="space-y-1">
            {authType.capacidades.map(auth => (
              <label 
                key={auth.id} 
                className={`flex items-center justify-between p-1.5 hover:bg-base-200 rounded-md text-sm ${!canInteract ? 'cursor-not-allowed' : ''}`}
              >
                <span className="text-sm">{auth.descricao}</span>
                <input
                  type="checkbox"
                  className="toggle toggle-primary toggle-sm"
                  checked={toggleStates[auth.codigo] || false}
                  onChange={(e) => handleToggle(auth, e.target.checked)}
                  disabled={!canInteract}
                />
              </label>
            ))}
          </div>
        </div>
      </div>
    );
}