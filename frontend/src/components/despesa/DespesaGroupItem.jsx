import React from 'react';
import { FaChevronDown, FaChevronRight, FaEdit, FaTrash } from 'react-icons/fa';
import { formatCurrency } from '../../utils/formattDateCurrency';

/**
 * Component for displaying a group of despesa items
 * @param {Object} props Component props
 * @returns {JSX.Element} DespesaGroupItem component
 */
const DespesaGroupItem = ({
    group,
    isExpanded,
    onToggle,
    onEdit,
    onDelete,
    onEditItem,
    onDeleteItem,
    canEdit,
    canDelete
}) => {
    return (
        <div className="card bg-base-100 shadow-sm">
            <div className="p-2">
                {/* Group Header */}
                <div className="flex justify-between items-center">
                    <div
                        className="flex items-center gap-1 cursor-pointer flex-grow hover:bg-base-200 p-1 rounded-md transition-colors duration-200"
                        onClick={onToggle}
                    >
                        {isExpanded ?
                            <FaChevronDown className="text-primary" /> :
                            <FaChevronRight className="text-primary" />
                        }
                        <div>
                            <h3 className="text-sm font-medium">{group.date}</h3>
                            <p className="text-xs text-gray-500">{group.lojaNome}</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <span className="font-bold text-sm md:text-base">
                            {formatCurrency(group.total)}
                        </span>

                        <div className="flex gap-1">
                            {canEdit && (
                                <button
                                    className="btn btn-xs btn-ghost text-primary"
                                    onClick={onEdit}
                                    title="Editar todos"
                                >
                                    <FaEdit />
                                </button>
                            )}

                            {canDelete && (
                                <button
                                    className="btn btn-xs btn-ghost text-error"
                                    onClick={onDelete}
                                    title="Excluir todos"
                                >
                                    <FaTrash />
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Expanded Content - Individual Registros */}
                {isExpanded && (
                    <div className="mt-2">
                        <div className="divider my-1"></div>
                        <div className="overflow-x-auto ml-6">
                            <table className="table table-xs w-full">
                                <thead>
                                    <tr>
                                        <th className="text-xs">Descrição</th>
                                        <th className="text-xs">Tipo</th>
                                        <th className="text-xs">Categoria</th>
                                        <th className="text-xs">Valor</th>
                                        <th className="text-xs">Ações</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {group.registros.map(registro => (
                                        <tr key={registro.id} className="hover">
                                            <td className="text-xs">{registro.descricao}</td>
                                            <td className="text-xs">{registro.tipoDespesa?.nome || 'N/A'}</td>
                                            <td className="text-xs">{registro.categoriaDespesa?.nome || 'N/A'}</td>
                                            <td className="text-xs font-medium">
                                                {formatCurrency(registro.valor)}
                                            </td>
                                            <td>
                                                <div className="flex gap-1">
                                                    {canEdit && (
                                                        <button
                                                            className="btn btn-xs btn-ghost text-primary p-0"
                                                            onClick={() => onEditItem(registro)}
                                                        >
                                                            <FaEdit size={12} />
                                                        </button>
                                                    )}
                                                    {canDelete && (
                                                        <button
                                                            className="btn btn-xs btn-ghost text-error p-0"
                                                            onClick={() => onDeleteItem(registro)}
                                                        >
                                                            <FaTrash size={12} />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default DespesaGroupItem;
