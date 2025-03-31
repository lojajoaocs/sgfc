import React from 'react';
import { FaEdit, FaTrashAlt } from 'react-icons/fa';
import { formatCurrency, formatDate, parseCurrencyForBackend } from '../../utils/formattDateCurrency';

export const getMetaIndividualColumns = ({
    metasIndividuais,
    hasEditPermission,
    hasDeletePermission,
    onEdit,
    onDelete
}) => {
    if (!metasIndividuais || !metasIndividuais.length) return [];

    // Define columns
    return [
        {
            header: 'Colaborador',
            accessor: 'colaborador',
            className: 'min-w-[40px]',
            render: (row) => row.colaborador?.username || row.colaborador?.email || 'N/A'
        },
        {
            header: 'Meta',
            accessor: 'meta',
            className: 'min-w-[40px]',
            render: (row) => row.meta?.nome || 'N/A'
        },
        {
            header: 'Valor Meta',
            accessor: 'valor_meta',
            className: 'min-w-[40px]',
            render: (row) => formatCurrency(row.valor_meta)
        },
        {
            header: 'Valor Realizado',
            accessor: 'valor_realizado',
            className: 'min-w-[40px]',
            render: (row) => formatCurrency(row.valor_realizado)
        },
        {
            header: 'Progresso',
            accessor: 'progresso',
            className: 'w-[50px]', // Make this column wider
            render: (row) => {
                const progress = calculateProgress(row.valor_realizado, row.valor_meta);

                // Updated color logic with red for zero progress
                const progressColor = 
                                    progress >= 100 ? 'bg-success' :
                                    progress >= 75 ? 'bg-info' :
                                    progress >= 30 ? 'bg-warning' :
                                    progress >= 10 ? 'bg-purple-500' : 'bg-error';

                return (
                    <div className="w-full">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-medium">{progress.toFixed(0)}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2.5">
                            <div
                                className={`h-2.5 rounded-full ${progressColor}`}
                                style={{ width: progress === 0 ? '3%' : `${progress}%` }}
                            ></div>
                        </div>
                    </div>
                );
            }
        },
        {
            header: 'Período',
            accessor: 'periodo',
            className: 'min-w-[120px]',
            render: (row) => (
                <div className="text-xs">
                    <div className="grid grid-cols-[40px_auto]">
                        <span>Início:</span>
                        <span>{formatDate(row.data_inicial)}</span>
                    </div>
                    <div className="grid grid-cols-[40px_auto]">
                        <span>Fim:</span>
                        <span>{formatDate(row.data_final)}</span>
                    </div>
                </div>
            )
        },
        {
            header: 'Ações',
            accessor: 'actions',
            cellClassName: 'text-center',
            className: 'w-[100px]',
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

    // Calculate progress percentage with proper parsing for currency values
    function calculateProgress(valorRealizado, valorMeta) {
        // Parse values if they are strings (formatted currency)
        const realizado = typeof valorRealizado === 'string'
            ? parseCurrencyForBackend(valorRealizado)
            : valorRealizado;

        const meta = typeof valorMeta === 'string'
            ? parseCurrencyForBackend(valorMeta)
            : valorMeta;

        if (!meta || meta === 0) return 0;
        const progress = (realizado / meta) * 100;
        return Math.min(Math.max(progress, 0), 100); // Clamp between 0 and 100
    }
};
