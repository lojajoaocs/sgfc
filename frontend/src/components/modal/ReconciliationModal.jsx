import React, { useState, useEffect } from 'react';
import { FaTimes, FaSave, FaRobot, FaUser, FaExchangeAlt, FaCheck, FaPlus, FaTrash, FaExclamationTriangle, FaArrowRight, FaSync, FaStore } from 'react-icons/fa';
import Loading from '../Loading';
import { formatCurrency, formatDateForDisplay } from '../../utils/formattDateCurrency';

export default function ReconciliationModal({
    isOpen,
    onClose,
    discrepancies = [],
    onResolve,
    isLoading = false
}) {
    const [resolutions, setResolutions] = useState([]);
    const [selectedStore, setSelectedStore] = useState('all');

    // Initialize resolutions when discrepancies change
    useEffect(() => {
        if (discrepancies.length > 0) {
            const initialResolutions = discrepancies.map(discrepancy => ({
                id: discrepancy.id,
                action: 'ignore', // Default action is to ignore
                systemRecord: discrepancy.systemRecord,
                userRecord: discrepancy.userRecord,
                type: discrepancy.type
            }));
            setResolutions(initialResolutions);
        } else {
            setResolutions([]);
        }
    }, [discrepancies]);

    // Group discrepancies by store
    const groupedByStore = React.useMemo(() => {
        return discrepancies.reduce((acc, discrepancy) => {
            const record = discrepancy.systemRecord || discrepancy.userRecord;
            if (!record || !record.loja) return acc;

            const lojaId = record.loja.id;
            if (!acc[lojaId]) {
                acc[lojaId] = {
                    id: lojaId,
                    nome: record.loja.nome || 'Loja Desconhecida',
                    discrepancies: []
                };
            }

            acc[lojaId].discrepancies.push(discrepancy);
            return acc;
        }, {});
    }, [discrepancies]);

    // Get list of unique stores for the filter
    const storeOptions = React.useMemo(() => {
        return Object.values(groupedByStore);
    }, [groupedByStore]);

    // Filter discrepancies based on selected store
    const filteredDiscrepancies = React.useMemo(() => {
        if (selectedStore === 'all') {
            return discrepancies;
        }

        return discrepancies.filter(discrepancy => {
            const record = discrepancy.systemRecord || discrepancy.userRecord;
            return record.loja?.id === selectedStore;
        });
    }, [discrepancies, selectedStore]);

    // Handle action change for a resolution
    const handleActionChange = (id, action) => {
        setResolutions(prev =>
            prev.map(resolution =>
                resolution.id === id
                    ? { ...resolution, action }
                    : resolution
            )
        );
    };

    // Handle submit
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (onResolve) {
            await onResolve(resolutions);
        }
    };

    // Get action options based on discrepancy type
    const getActionOptions = (type) => {
        switch (type) {
            case 'missing_user':
                return [
                    { value: 'ignore', label: 'Ignorar', icon: <FaTimes className="text-gray-500" /> },
                    { value: 'create_user', label: 'Criar Registro Manual', icon: <FaPlus className="text-success" /> }
                ];
            case 'value_difference':
                return [
                    { value: 'ignore', label: 'Ignorar', icon: <FaTimes className="text-gray-500" /> },
                    { value: 'update_user', label: 'Atualizar Manual', icon: <FaUser className="text-primary" /> },
                    { value: 'update_system', label: 'Atualizar Sistema', icon: <FaRobot className="text-info" /> }
                ];
            case 'extra_user':
                return [
                    { value: 'ignore', label: 'Ignorar', icon: <FaTimes className="text-gray-500" /> },
                    { value: 'create_system', label: 'Criar Registro Sistema', icon: <FaPlus className="text-info" /> }
                ];
            default:
                return [
                    { value: 'ignore', label: 'Ignorar', icon: <FaTimes className="text-gray-500" /> }
                ];
        }
    };

    // Get badge for discrepancy type
    const getTypeBadge = (type) => {
        switch (type) {
            case 'missing_user':
                return (
                    <div className="tooltip" data-tip="Registro do sistema sem correspondente manual">
                        <span className="badge badge-sm badge-info gap-1">
                            <FaRobot size={10} />
                            <span className="hidden sm:inline">Sistema</span>
                        </span>
                    </div>
                );
            case 'value_difference':
                return (
                    <div className="tooltip" data-tip="Diferença de valor entre registros">
                        <span className="badge badge-sm badge-error gap-1">
                            <FaExchangeAlt size={10} />
                            <span className="hidden sm:inline">Diferença</span>
                        </span>
                    </div>
                );
            case 'extra_user':
                return (
                    <div className="tooltip" data-tip="Registro manual sem correspondente no sistema">
                        <span className="badge badge-sm badge-warning gap-1">
                            <FaExclamationTriangle size={10} />
                            <span className="hidden sm:inline">Manual</span>
                        </span>
                    </div>
                );
            default:
                return (
                    <span className="badge badge-sm badge-ghost">
                        Desconhecido
                    </span>
                );
        }
    };

    if (!isOpen) return null;

    return (
        <dialog open={isOpen} className="modal modal-bottom sm:modal-middle">
            <div className="modal-box max-w-4xl p-3 border-1 border-white">
                {/* Header */}
                <div className="flex justify-between items-center mb-2">
                    <h3 className="text-base font-medium flex items-center gap-2">
                        <FaExchangeAlt className="text-info" />
                        Reconciliação de Registros
                    </h3>
                    <button
                        onClick={onClose}
                        className="btn btn-xs btn-circle btn-ghost"
                    >
                        <FaTimes />
                    </button>
                </div>

                {isLoading ? (
                    <Loading />
                ) : (
                    <>
                        <div className="bg-base-200 p-2 rounded-lg mb-3">
                            <p className="text-xs">
                                Foram encontradas <span className="font-bold">{discrepancies.length}</span> discrepâncias
                                entre os registros do sistema e os registros manuais. Selecione a ação desejada para cada discrepância.
                            </p>
                        </div>

                        {/* Store Filter - Only show if we have multiple stores */}
                        {storeOptions.length > 1 && (
                            <div className="form-control mb-3">
                                <label className="label py-0">
                                    <span className="label-text text-xs">Filtrar por Loja</span>
                                </label>
                                <select
                                    value={selectedStore}
                                    onChange={(e) => setSelectedStore(e.target.value)}
                                    className="select select-bordered select-sm"
                                >
                                    <option value="all">Todas as Lojas</option>
                                    {storeOptions.map(store => (
                                        <option key={store.id} value={store.id}>
                                            {store.nome} ({store.discrepancies.length})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-2">
                            {/* Compact view for mobile */}
                            <div className="block md:hidden">
                                {filteredDiscrepancies.map((discrepancy) => {
                                    const { id, type, systemRecord, userRecord } = discrepancy;
                                    const resolution = resolutions.find(r => r.id === id) || { action: 'ignore' };

                                    const systemValue = systemRecord ? parseFloat(String(systemRecord.valor).replace(/\./g, '').replace(',', '.')) : 0;
                                    const userValue = userRecord ? parseFloat(String(userRecord.valor).replace(/\./g, '').replace(',', '.')) : 0;
                                    const difference = systemValue - userValue;

                                    // Get store name
                                    const lojaNome = systemRecord?.loja?.nome || userRecord?.loja?.nome || 'Loja Desconhecida';

                                    return (
                                        <div key={id} className="card bg-base-100 shadow-sm mb-3">
                                            <div className="card-body p-3">
                                                <div className="flex justify-between items-start">
                                                    <div>
                                                        {getTypeBadge(type)}
                                                        {/* Add store name here */}
                                                        <h4 className="text-xs font-medium mt-1">
                                                            <FaStore className="inline mr-1" size={10} />
                                                            {lojaNome}
                                                        </h4>
                                                        <h4 className="text-xs font-medium mt-1">
                                                            {userRecord?.descricao || systemRecord?.descricao || 'Sem descrição'}
                                                        </h4>
                                                        <p className="text-xs opacity-70">
                                                            {formatDateForDisplay(userRecord?.data || systemRecord?.data)}
                                                        </p>
                                                    </div>
                                                    <div className="text-right">
                                                        {systemRecord && (
                                                            <div className="flex items-center gap-1 text-xs">
                                                                <FaRobot className="text-info" size={10} />
                                                                <span className="font-medium">{formatCurrency(systemValue)}</span>
                                                            </div>
                                                        )}
                                                        {userRecord && (
                                                            <div className="flex items-center gap-1 text-xs">
                                                                <FaUser className="text-primary" size={10} />
                                                                <span className="font-medium">{formatCurrency(userValue)}</span>
                                                            </div>
                                                        )}
                                                        {type === 'value_difference' && (
                                                            <div className={`text-xs font-medium ${difference > 0 ? 'text-error' : difference < 0 ? 'text-success' : ''}`}>
                                                                Dif: {formatCurrency(difference)}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="mt-2">
                                                    <label className="text-xs font-medium">Ação:</label>
                                                    <select
                                                        value={resolution.action}
                                                        onChange={(e) => handleActionChange(id, e.target.value)}
                                                        className="select select-bordered select-xs w-full mt-1"
                                                    >
                                                        {getActionOptions(type).map(option => (
                                                            <option key={option.value} value={option.value}>
                                                                {option.label}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Table view for desktop */}
                            <div className="hidden md:block overflow-x-auto">
                                <table className="table table-xs w-full">
                                    <thead>
                                        <tr>
                                            <th className="text-xs">Tipo</th>
                                            <th className="text-xs">Loja</th>
                                            <th className="text-xs">Data</th>
                                            <th className="text-xs">Descrição</th>
                                            <th className="text-xs">Sistema</th>
                                            <th className="text-xs">Manual</th>
                                            <th className="text-xs">Diferença</th>
                                            <th className="text-xs">Ação</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredDiscrepancies.map((discrepancy) => {
                                            const { id, type, systemRecord, userRecord } = discrepancy;
                                            const resolution = resolutions.find(r => r.id === id) || { action: 'ignore' };

                                            // Safely parse values to handle different formats
                                            const systemValue = systemRecord
                                                ? (typeof systemRecord.valor === 'string'
                                                    ? parseFloat(systemRecord.valor.replace(/\./g, '').replace(',', '.'))
                                                    : parseFloat(systemRecord.valor)) || 0
                                                : 0;

                                            const userValue = userRecord
                                                ? (typeof userRecord.valor === 'string'
                                                    ? parseFloat(userRecord.valor.replace(/\./g, '').replace(',', '.'))
                                                    : parseFloat(userRecord.valor)) || 0
                                                : 0;

                                            const difference = systemValue - userValue;
                                            const lojaNome = systemRecord?.loja?.nome || userRecord?.loja?.nome || 'Desconhecida';

                                            return (
                                                <tr key={id} className="hover:bg-base-200">
                                                    <td className="text-xs">
                                                        {getTypeBadge(type)}
                                                    </td>
                                                    <td className="text-xs font-medium">
                                                        {/* Make store name more prominent */}
                                                        <div className="flex items-center gap-1">
                                                            <FaStore size={10} className="text-secondary" />
                                                            {lojaNome}
                                                        </div>
                                                    </td>
                                                    <td className="text-xs">
                                                        {formatDateForDisplay(userRecord?.data || systemRecord?.data)}
                                                    </td>
                                                    <td className="text-xs">
                                                        {userRecord?.descricao || systemRecord?.descricao || 'Sem descrição'}
                                                    </td>
                                                    <td className="text-xs">
                                                        {systemRecord ? (
                                                            <div className="flex flex-col">
                                                                <div className="flex items-center gap-1">
                                                                    <FaRobot size={10} className="text-info" />
                                                                    <span>{systemRecord.tipoPagamento?.descricao || 'N/A'}</span>
                                                                </div>
                                                                <span className="font-medium">{formatCurrency(systemValue)}</span>
                                                                <span className="text-xs opacity-70">{systemRecord.descricao || 'Sem descrição'}</span>
                                                            </div>
                                                        ) : (
                                                            <span className="text-gray-400">Não existe</span>
                                                        )}
                                                    </td>
                                                    <td className="text-xs">
                                                        {userRecord ? (
                                                            <div className="flex flex-col">
                                                                <div className="flex items-center gap-1">
                                                                    <FaUser size={10} className="text-primary" />
                                                                    <span>{userRecord.tipoPagamento?.descricao || 'N/A'}</span>
                                                                </div>
                                                                <span className="font-medium">{formatCurrency(userValue)}</span>
                                                                <span className="text-xs opacity-70">{userRecord.descricao || 'Sem descrição'}</span>
                                                            </div>
                                                        ) : (
                                                            <span className="text-gray-400">Não existe</span>
                                                        )}
                                                    </td>
                                                    <td className="text-xs">
                                                        {type === 'value_difference' ? (
                                                            <span className={`font-medium ${difference > 0 ? 'text-error' : difference < 0 ? 'text-success' : ''}`}>
                                                                {formatCurrency(difference)}
                                                            </span>
                                                        ) : type === 'missing_user' ? (
                                                            <span className="text-info">Registro faltante</span>
                                                        ) : type === 'extra_user' ? (
                                                            <span className="text-warning">Registro extra</span>
                                                        ) : (
                                                            <span className="text-gray-400">-</span>
                                                        )}
                                                    </td>
                                                    <td className="text-xs">
                                                        <select
                                                            value={resolution.action}
                                                            onChange={(e) => handleActionChange(id, e.target.value)}
                                                            className="select select-bordered select-xs w-full max-w-xs"
                                                        >
                                                            {getActionOptions(type).map(option => (
                                                                <option key={option.value} value={option.value}>
                                                                    {option.label}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            {/* Summary and Actions */}
                            <div className="flex flex-col sm:flex-row justify-between items-center gap-2 mt-4">
                                <div className="text-xs">
                                    <span className="font-medium">Total de discrepâncias:</span> {filteredDiscrepancies.length}
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        className="btn btn-sm btn-outline"
                                        disabled={isLoading}
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="submit"
                                        className="btn btn-sm btn-primary"
                                        disabled={isLoading || resolutions.every(r => r.action === 'ignore')}
                                    >
                                        {isLoading ? (
                                            <>
                                                <span className="loading loading-spinner loading-xs"></span>
                                                Processando...
                                            </>
                                        ) : (
                                            <>
                                                <FaSave className="mr-1" />
                                                Aplicar Resoluções
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </form>
                    </>
                )}
            </div>
            <div className="modal-backdrop" onClick={onClose}></div>
        </dialog>
    );
}

