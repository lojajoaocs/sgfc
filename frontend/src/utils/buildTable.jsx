import { FaEdit, FaTrashAlt } from 'react-icons/fa';
import avatar from '../assets/avatar.jpg';

export function buildTable(data, handleEdit, handleDelete,isAdmin, handleActiveChange, capacidadesArray) {
  if (!data?.length) return [];

  /* const isAdmin = await isCurrentAdmin();*/
  console.log('isAdmin', isAdmin, capacidadesArray);

  /* const processedData = data.map(user => ({
    ...user,
    capacidadesArray: capacidades(user.capacidades),
  })); */
  //console.log('Processed Data:', processedData);
  const hiddenFields = ['id', 'profile_img', 'capacidadesArray', 'capacidades', 'isAdmin', 'colaboradores', 'ativo'];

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
    ...Object.keys(data[0])
      .filter(key => !hiddenFields.includes(key))
      .map(key => ({
        header: customHeaders[key] || key.charAt(0).toUpperCase() + key.slice(1),
        accessor: key,
      })),
      {
        header: 'Status',
        accessor: 'ativo',
        cellClassName: 'text-center',
        render: (row) => (
          <div className="flex items-center gap-2 justify-center w-[100px]">
            <span className={`px-2 py-1 rounded-full text-xs  min-w-[60px] text-center ${row.ativo ? 'bg-success/20 text-success' : 'bg-error/20 text-error'}`}>
              {row.ativo ? 'Ativo' : 'Inativo'}
            </span>
            <input
              type="checkbox"
              className={`toggle ${row.ativo ? 'toggle-success' : 'toggle-error'}`}
              checked={row.ativo}
              onChange={() => handleActiveChange(row.id, row.ativo)}
              onClick={(e) => e.stopPropagation()}
              disabled={!isAdmin && !(capacidadesArray?.includes('COD2'))}
            />
          </div>
        )
      },

    {
      header: 'Ações',
      render: (row) => (
        <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
          {/*  {(row.capacidadesArray?.includes('COD2') || isAdmin) && ( }
            
              <button
                onClick={() => handleEdit(row.id)}
                className="btn btn-xs btn-ghost tooltip"
                data-tip="Editar"
                disabled={!isAdmin || (!row.capacidadesArray?.includes('COD2')) }
                
              >
                <FaEdit className="w-4 h-4" />
              </button> */}
              <button
                onClick={() => handleDelete(row.id)}
                className="btn btn-xs btn-ghost tooltip bg-error/20 text-error"
                data-tip="Deletar"
                disabled={!isAdmin && !(capacidadesArray?.includes('COD2'))}
              >
                <FaTrashAlt className="w-4 h-4 text-error" />
              </button>
            
         {/*  )} */}
        </div>
      )
    }
  ];

  return columns;
}