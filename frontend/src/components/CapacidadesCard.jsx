import React, { useState, useEffect } from 'react';

export default function CapacidadesCard({ 
  authType, 
  initialUserAuths, 
  onAuthChange, 
  currentUserIsAdmin 
}) {
  const [toggleStates, setToggleStates] = useState({});

  // Determine if current user is admin
  const isAdmin = currentUserIsAdmin || false;
  
  // Check if user has any permission from this type
  const hasTypePermission = authType.capacidades.some(auth => 
    initialUserAuths.some(userAuth => userAuth.codigo === auth.codigo)
  );
  
  // User can interact if they're admin or have a permission from this type
  const canInteract = isAdmin || hasTypePermission;

  // Initialize toggle states based on user's current authorizations
  useEffect(() => {
    const initial = {};
    authType.capacidades.forEach(auth => {
      initial[auth.codigo] = initialUserAuths.some(userAuth => userAuth.codigo === auth.codigo);
    });
    setToggleStates(initial);
  }, [authType, initialUserAuths]);

  // Handle toggle changes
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
                className={`toggle toggle-sm ${toggleStates[auth.codigo] ? 'toggle-success' : 'toggle-neutral'}`}
                checked={toggleStates[auth.codigo] || false}
                onChange={(e) => handleToggle(auth, e.target.checked)}
                disabled={!canInteract}
              />
            </label>
          ))}
        </div>
        <p className="text-xs text-gray-500">Code: {authType.codigo}</p>
      </div>
    </div>
  );
}
