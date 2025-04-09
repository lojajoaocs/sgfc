import React from 'react';
import { FaEdit, FaTrash, FaChevronDown, FaChevronRight, FaMoneyBill, FaCreditCard, FaWallet, FaRobot, FaEye } from 'react-icons/fa';
import { formatCurrency } from '../../utils/formattDateCurrency';

export default function CaixaGroupItem({
    group,
    isExpanded,
    onToggle,
    onEdit,
    onDelete,
    onEditItem,
    onDeleteItem,
    canEdit,
    canDelete,
    isSystemRecord = false
}) {
    // Get payment type icon based on name or type
    const getPaymentIcon = (registro) => {
        if (!registro.tipoPagamento) return <FaWallet />;

        const tipo = registro.tipoPagamento.tipo?.toLowerCase() || '';
        const nome = registro.tipoPagamento.descricao?.toLowerCase() || '';

        if (tipo === 'dinheiro' || nome.includes('dinheiro'))
            return <FaMoneyBill className="text-success" />;
        if (tipo === 'cartao_credito' || nome.includes('crédito') || nome.includes('credito'))
            return <FaCreditCard className="text-primary" />;
        if (tipo === 'cartao_debito' || nome.includes('débito') || nome.includes('debito'))
            return <FaCreditCard className="text-info" />;
        if (tipo === 'pix' || nome.includes('pix'))
            return <FaWallet className="text-warning" />;

        return <FaWallet />;
    };

    return (
        <div className={`card ${isSystemRecord ? 'bg-info/5' : 'bg-base-100'} shadow-sm`}>
            {/* Group Header - Modified to be smaller */}
            <div
                className="p-2 flex justify-between items-center cursor-pointer hover:bg-base-200 transition-colors duration-150"
                onClick={onToggle}
            >
                <div className="flex items-center gap-2">
                    {isExpanded ? <FaChevronDown size={12} /> : <FaChevronRight size={12} />}
                    <div className="font-medium text-sm">{group.date}</div>
                    <div className="badge badge-sm badge-outline">{group.lojaNome}</div>
                    {isSystemRecord && (
                        <div className="badge badge-sm badge-info gap-1">
                            <FaRobot size={10} /> Sistema
                        </div>
                    )}
                    <div className="text-xs text-gray-500">
                        {group.registros.length} {group.registros.length === 1 ? 'registro' : 'registros'}
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <div className="badge badge-sm badge-primary">
                        {formatCurrency(group.total)}
                    </div>

                    {canEdit && onEdit && (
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

                    {canDelete && onDelete && (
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

            {/*  In the expanded content section: */}
            {isExpanded && (
                <div className="px-3 pb-3 pt-0 ml-4">
                    <div className="divider my-1"></div>
                    <div className="overflow-x-auto">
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
                                    <tr
                                        key={registro.id}
                                        className={`hover cursor-pointer ${registro.sistema ? 'bg-info/5' : ''}`}
                                        onDoubleClick={() => onEditItem && onEditItem(registro)}
                                        title={onEditItem ? (isSystemRecord ? "Clique para visualizar" : "Duplo clique para editar") : ""}
                                    >
                                        <td className="text-xs flex items-center gap-1">
                                            {(registro.sistema || isSystemRecord) && <FaRobot size={10} className="text-info" />}
                                            {registro.descricao || 'Sem descrição'}
                                        </td>
                                        <td className="text-xs">
                                            <div className="flex items-center gap-1">
                                                {getPaymentIcon(registro)}
                                                <span>
                                                    {registro.tipoPagamento?.descricao || 'N/A'}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="text-xs">{registro.categoriaPagamento?.nome || 'N/A'}</td>
                                        <td className="text-xs font-medium">
                                            {formatCurrency(registro.valor)}
                                        </td>
                                        <td>
                                            <div className="flex gap-1">
                                                {onEditItem && (
                                                    <button
                                                        className={`btn btn-xs btn-ghost ${isSystemRecord ? 'text-info' : 'text-primary'} p-0`}
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            onEditItem(registro);
                                                        }}
                                                        title={isSystemRecord ? "Visualizar" : "Editar"}
                                                    >
                                                        {isSystemRecord ? <FaEye size={12} /> : <FaEdit size={12} />}
                                                    </button>
                                                )}
                                                {canDelete && onDeleteItem && !isSystemRecord && !registro.sistema && (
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
}

