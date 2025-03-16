import { FaEdit, FaTrashAlt } from 'react-icons/fa';
import avatar from '../assets/avatar.jpg';
import { capacidades } from './capacidades';

export function buildTable(data, handleEdit, handleDelete, isAdmin) {
  if (!data?.length) return [];

  const processedData = data.map(user => ({
    ...user,
    capacidadesArray: capacidades(user.capacidades),
    isAdmin: user?.colaboradores?.[0]?.funcao?.codigo === 'ADMIN'
  }));

  const hiddenFields = ['id', 'profile_img', 'capacidadesArray', 'capacidades', 'isAdmin', 'colaboradores'];
  
  const customHeaders = {
    displayName: 'Nome',
    email: 'E-mail',
    username: 'Usuário',
    fullName: 'Nome',
    display_name: 'Apelido',
  };

  const columns = [
    {
      header: '',
      accessor: 'profileImg',
      render: (row) => (
        <div className="avatar">
          <div className="w-8 h-8 rounded-full">
            <img src={row.profileImg || avatar} alt="Profile" className="object-cover" />
          </div>
        </div>
      )
    },
    ...Object.keys(processedData[0])
      .filter(key => !hiddenFields.includes(key))
      .map(key => ({
        header: customHeaders[key] || key.charAt(0).toUpperCase() + key.slice(1),
        accessor: key,
      })),
    {
      header: 'Ações',
      render: (row) => (
        <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
          {(row.capacidadesArray?.includes('COD2') || isAdmin) && (
            <>
              <button
                onClick={() => handleEdit(row.id)}
                className="btn btn-xs btn-ghost tooltip"
                data-tip="Editar"
              >
                <FaEdit className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleDelete(row.id)}
                className="btn btn-xs btn-ghost tooltip"
                data-tip="Deletar"
              >
                <FaTrashAlt className="w-4 h-4 text-error" />
              </button>
            </>
          )}
        </div>
      )
    }
  ];

  return columns;
}