import React from 'react';
import useUsuarios from '../../hooks/useUsuarios';
import avatar from '../../assets/avatar.jpg';

export default function ProfileImage({ publicId, size = 'w-8 h-8', className = '' }) {
  // Get the useProfileImageUrl function from the useUsuarios hook
  const { useProfileImageUrl } = useUsuarios();
  
  // Only use the hook if we have a valid publicId
  const { data: imageUrl } = useProfileImageUrl(
    publicId && publicId !== '' ? publicId : null
  );
  
  return (
    <div className="avatar">
      <div className={`${size} rounded-full bg-base-200 overflow-hidden ${className}`}>
        <img 
          src={imageUrl || avatar} 
          alt="Profile" 
          className="w-full h-full object-cover"
          onError={(e) => {
            e.target.src = avatar;
            e.target.onerror = null;
          }}
        />
      </div>
    </div>
  );
}
