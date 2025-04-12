import React from 'react';
import { FaChevronDown, FaChevronRight, FaEdit, FaTrash, FaFileImage } from 'react-icons/fa';
import { formatCurrency } from '../../utils/formattDateCurrency';

/**
 * Component for displaying a group of despesa ponto extra items
 * @param {Object} props Component props
 * @returns {JSX.Element} DespesaPontoExtraGroupItem component
 */
export default function DespesaPontoExtraGroupItem({
    group,
    isExpanded,
    onToggle,
    onEdit,
    onDelete,
    onEditItem,
    onDeleteItem,
    onViewComprovante,
    canEdit,
    canDelete,
}) {
    return (
        <div className="card bg-base-100 shadow-sm">
            {/* Group Header */}
            <div
                className="p-2 flex justify-between items-center cursor-pointer hover:bg-base-200 transition-colors duration-150"
                onClick={onToggle}
            >
                <div className="flex items-center gap-2">
                    {isExpanded ? <FaChevronDown size={12} /> : <FaChevronRight size={12} />}
                    <div className="font-medium text-sm">{group.date}</div>
                    <div className="badge badge-sm badge-outline">{group.lojaNome}</div>
                    <div className="badge badge-sm badge-primary">{group.pontoExtraNome}</div>
                    <div className="text-xs text-gray-500">
                        {group.registros.length} {group.registros.length === 1 ? 'registro' : 'registros'}
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <span className="font-bold text-xs bg-error/10 text-error px-2 py-0.5 rounded-full">
                        {formatCurrency(group.total)}
                    </span>

                    {canEdit && (
                        <button
                            className="btn btn-xs btn-ghost tooltip bg-primary/20 text-primary"
                            onClick={(e) => {
                                e.stopPropagation();
                                onEdit(group);
                            }}
                            title="Editar Grupo"
                        >
                            <FaEdit size={10} />
                        </button>
                    )}

                    {canDelete && (
                        <button
                            className="btn btn-xs btn-ghost tooltip bg-error/20 text-error"
                            onClick={(e) => {
                                e.stopPropagation();
                                onDelete(group);
                            }}
                            title="Excluir Grupo"
                        >
                            <FaTrash size={10} />
                        </button>
                    )}
                </div>
            </div>

            {/* Expanded Content - Individual Registros */}
            {isExpanded && (
                <div className="px-3 pb-3 pt-0 ml-4">
                    <div className="divider my-1"></div>
                    <div className="overflow-x-auto">
                        <table className="table table-xs w-full">
                            <thead>
                                <tr>
                                    <th className="text-xs min-w-[100px]">Descrição</th>
                                    <th className="text-xs min-w-[80px]">Tipo</th>
                                    <th className="text-xs min-w-[80px]">Categoria</th>
                                    <th className="text-xs min-w-[80px]">Ponto Extra</th>
                                    <th className="text-xs min-w-[60px]">Valor</th>
                                    <th className="text-xs min-w-[30px] text-center">Comprovante</th>
                                    <th className="text-xs min-w-[60px] text-center">Ações</th>
                                </tr>
                            </thead>
                            <tbody>
                                {group.registros.map(registro => (
                                    <tr
                                        key={registro.id}
                                        className="hover cursor-pointer"
                                        onDoubleClick={() => canEdit && onEditItem(registro)}
                                        title={canEdit ? "Duplo clique para editar" : ""}
                                    >
                                        <td className="text-xs truncate">{registro.descricao || 'Sem descrição'}</td>
                                        <td className="text-xs truncate">{registro.tipoDespesa?.nome || 'N/A'}</td>
                                        <td className="text-xs truncate">{registro.categoriaDespesa?.nome || 'N/A'}</td>
                                        <td className="text-xs truncate">{registro.pontosExtras?.nome || 'N/A'}</td>
                                        <td className="text-xs font-medium text-error">
                                            {formatCurrency(registro.valor)}
                                        </td>
                                        <td className="text-xs text-center">
                                            {registro.comprovante ? (
                                                <button
                                                    className="btn btn-xs btn-ghost text-info p-0"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onViewComprovante(registro);
                                                    }}
                                                    title="Ver Comprovante"
                                                >
                                                    <FaFileImage size={14} className="text-info" />
                                                </button>
                                            ) : (
                                                <span className="text-gray-300">-</span>
                                            )}
                                        </td>
                                        <td>
                                            <div className="flex gap-1 justify-center">
                                                {canEdit && (
                                                    <button
                                                        className="btn btn-xs btn-ghost text-primary p-0"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            onEditItem(registro);
                                                        }}
                                                    >
                                                        <FaEdit size={12} />
                                                    </button>
                                                )}
                                                {canDelete && (
                                                    <button
                                                        className="btn btn-xs btn-ghost text-error p-0"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            onDeleteItem(registro);
                                                        }}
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
    );
};

