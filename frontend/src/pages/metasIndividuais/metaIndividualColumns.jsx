import React from 'react';
import { FaEdit, FaTrashAlt } from 'react-icons/fa';
import { formatCurrency } from '../../utils/formattDateCurrency';

export const getMetaIndividualColumns = ({
    metasIndividuais,
    hasEditPermission,
    hasDeletePermission,
    onEdit,
    onDelete
}) => {
    if (!metasIndividuais || !metasIndividuais.length) return [];

    // Format date for display
    const formatDate = (dateString) => {
        if (!dateString) return '';
        
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return dateString;
        
        return new Intl.DateTimeFormat('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        }).format(date);
    };

    // Calculate progress percentage
    const calculateProgress = (valorRealizado, valorMeta) => {
        if (!valorMeta || valorMeta === 0) return 0;
        const progress = (valorRealizado / valorMeta) * 100;
        return Math.min(Math.max(progress, 0), 100); // Clamp between 0 and 100
    };

    // Define columns
    return [
        {
            header: 'Colaborador',
            accessor: 'colaborador',
            render: (row) => row.colaborador?.username || row.colaborador?.email || 'N/A'
        },
        {
            header: 'Meta',
            accessor: 'meta',
            render: (row) => row.meta?.nome || 'N/A'
        },
        {
            header: 'Valor Meta',
            accessor: 'valor_meta',
            render: (row) => formatCurrency(row.valor_meta)
        },
        {
            header: 'Valor Realizado',
            accessor: 'valor_realizado',
            render: (row) => formatCurrency(row.valor_realizado)
        },
        {
            header: 'Progresso',
            accessor: 'progresso',
            render: (row) => {
                const progress = calculateProgress(row.valor_realizado, row.valor_meta);
                const progressColor = progress >= 100 ? 'bg-success' : 
                                     progress >= 75 ? 'bg-info' : 
                                     progress >= 50 ? 'bg-warning' : 'bg-error';
                
                return (
                    <div className="w-full">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-medium">{progress.toFixed(0)}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2.5">
                            <div 
                                className={`h-2.5 rounded-full ${progressColor}`} 
                                style={{ width: `${progress}%` }}
                            ></div>
                        </div>
                    </div>
                );
            }
        },
        {
            header: 'Período',
            accessor: 'periodo',
            render: (row) => (
                <div className="text-xs">
                    <div>Início: {formatDate(row.data_inicial)}</div>
                    <div>Fim: {formatDate(row.data_final)}</div>
                </div>
            )
        },
        {
            header: 'Ações',
            accessor: 'actions',
            cellClassName: 'text-center',
            render: (row) => (
                <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                    <button
                        className={`btn btn-xs btn-ghost tooltip bg-info/20 text-info ${!hasEditPermission ? 'opacity-50 cursor-not-allowed' : ''}`}
                        data-tip="Editar"
                        onClick={() => onEdit(row.id)}
                        disabled={!hasEditPermission}
                    >
                        <FaEdit />
                    </button>
                    <button
                        className={`btn btn-xs btn-ghost tooltip bg-error/20 text-error ${!hasDeletePermission ? 'opacity-50 cursor-not-allowed' : ''}`}
                        data-tip="Deletar"
                        onClick={() => onDelete(row.id, row.colaborador?.username || row.colaborador?.email || 'Meta Individual')}
                        disabled={!hasDeletePermission}
                    >
                        <FaTrashAlt />
                    </button>
                </div>
            )
        }
    ];
};
