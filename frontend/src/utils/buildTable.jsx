import { FaEdit, FaTrashAlt } from 'react-icons/fa';
import avatar from '../assets/avatar.jpg';
import { useState } from 'react';
import { capacidades } from './capacidades';

export function buildTable(data, handleEdit, handleDelete, capacidadeRebuild = true) {
  //console.log('Building table with data:', data);
  if (!data || data.length === 0) {
    //setFilteredUsers([]);
    return [];
  }

  const admin = data?.funcao?.codigo;

  const capacidadesArray = capacidades(data);

  // Dynamically create columns from first user object keys
  if (data.length > 0) {
    const dynamicColumns = [{
      header: '',
      accessor: 'profileImg',
      render: (row) => (

        <div className="avatar">
          <div className="w-8 h-8 rounded-full">
            <img
              src={row.profileImg || avatar}
              alt="Profile"
              className="object-cover"
            />
          </div>
        </div>
      )
    },

    ...Object.keys(data[0])
      .filter(key => key !== '_id' && key !== '__v') // Exclude MongoDB specific fields
      .map(key => ({
        header: key.charAt(0).toUpperCase() + key.slice(1), // Capitalize header
        accessor: key,

      }))];

    const customHeaders = {
      displayName: 'Nome',
      email: 'E-mail',
      profileImg: 'P',

      // Add more custom headers as needed
    };

    const finalColumns = dynamicColumns.map(col => ({
      ...col,
      header: customHeaders[col.accessor] || col.header
    }));

    // Add custom action column
    finalColumns.push({
      header: 'Ações',
      render: (row) => (

        <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>

          {(capacidadesArray.includes('COD2') || { admin }) && (

            <button
              onClick={() => handleEdit(row._id)}
              className="btn btn-xs btn-ghost tooltip"
              data-tip="Editar"
            >
              <FaEdit className="w-4 h-4" />
            </button>
          )}
          {(capacidadesArray.includes('COD2') || { admin }) && (
            <button
              onClick={() => handleDelete(row._id)}
              className="btn btn-xs btn-ghost tooltip"
              data-tip="Deletar"
            >
              <FaTrashAlt className="w-4 h-4 text-error" />
            </button>

          )}
        </div>
      )
    });
    //setColumns(finalColumns);
    //console.log('Dynamic Columns:', finalColumns);
    return finalColumns;
  }
  //setIsLoading(false);

};