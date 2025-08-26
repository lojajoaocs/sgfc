import React, { useState } from 'react';
import { FaPlus, FaEdit, FaTrash, FaCalendarAlt, FaMoneyBillWave } from 'react-icons/fa';
import { useMetaIndividualVendas } from '../../hooks/useMetaIndividualVendas';
import { formatCurrencyInput } from '../../utils/formattDateCurrency';

export default function MetaIndividualVendasPanel({ metaIndividualId }) {
    const {
        vendas,
        totalFromVendas,
        isLoading,
        addVenda,
        updateVenda,
        deleteVenda,
        isAddingVenda,
        isUpdatingVenda,
        isDeletingVenda
    } = useMetaIndividualVendas(metaIndividualId);

    const [isAddingNew, setIsAddingNew] = useState(false);
    const [editingVenda, setEditingVenda] = useState(null);
    const [newVenda, setNewVenda] = useState({
        data_venda: new Date().toISOString().split('T')[0],
        valor: '',
        descricao: ''
    });

    const handleAddVenda = async () => {
        if (!newVenda.valor || !newVenda.data_venda) {
            return;
        }

        await addVenda(newVenda);
        setNewVenda({
            data_venda: new Date().toISOString().split('T')[0],
            valor: '',
            descricao: ''
        });
        setIsAddingNew(false);
    };

    const handleUpdateVenda = async () => {
        if (!editingVenda || !editingVenda.valor || !editingVenda.data_venda) {
            return;
        }

        await updateVenda({
            vendaId: editingVenda.id,
            vendaData: {
                data_venda: editingVenda.data_venda,
                valor: editingVenda.valor,
                descricao: editingVenda.descricao
            }
        });
        setEditingVenda(null);
    };

    const handleDeleteVenda = async (vendaId) => {
        if (window.confirm('Tem certeza que deseja remover esta venda?')) {
            await deleteVenda(vendaId);
        }
    };

    const formatDateForInput = (dateString) => {
        return new Date(dateString).toISOString().split('T')[0];
    };

    if (isLoading) {
        return <div className="text-xs text-gray-500">Carregando vendas...</div>;
    }

    return (
        <div className="col-span-2 mt-2">
            <div className="bg-base-200 rounded-lg p-3 border border-base-300">
                <div className="flex items-center justify-between mb-2">
                    <h4 className="text-xs font-bold flex items-center gap-2">
                        <FaMoneyBillWave className="text-primary text-xs" />
                        Histórico de Vendas
                    </h4>
                    <button
                        onClick={() => setIsAddingNew(!isAddingNew)}
                        className="btn btn-xs btn-primary"
                        disabled={isAddingVenda}
                    >
                        <FaPlus /> Nova
                    </button>
                </div>

                {/* Total Display */}
                <div className="bg-primary bg-opacity-10 rounded p-2 mb-2">
                    <div className="text-xs font-bold text-primary text-center">
                        Total: R$ {totalFromVendas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </div>
                </div>

                {/* Add New Sale Form */}
                {isAddingNew && (
                    <div className="bg-base-100 rounded p-2 mb-2 space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                            <input
                                type="date"
                                value={newVenda.data_venda}
                                onChange={(e) => setNewVenda({...newVenda, data_venda: e.target.value})}
                                className="input input-xs input-bordered"
                            />
                            <input
                                type="text"
                                placeholder="R$ 0,00"
                                value={newVenda.valor}
                                onChange={(e) => setNewVenda({...newVenda, valor: formatCurrencyInput(e.target.value)})}
                                className="input input-xs input-bordered"
                            />
                        </div>
                        <input
                            type="text"
                            placeholder="Descrição (opcional)"
                            value={newVenda.descricao}
                            onChange={(e) => setNewVenda({...newVenda, descricao: e.target.value})}
                            className="input input-xs input-bordered w-full"
                        />
                        <div className="flex gap-2">
                            <button
                                onClick={handleAddVenda}
                                className="btn btn-xs btn-success flex-1"
                                disabled={isAddingVenda || !newVenda.valor}
                            >
                                Adicionar
                            </button>
                            <button
                                onClick={() => setIsAddingNew(false)}
                                className="btn btn-xs btn-outline"
                            >
                                Cancelar
                            </button>
                        </div>
                    </div>
                )}

                {/* Sales List */}
                <div className="space-y-1 max-h-32 overflow-y-auto">
                    {vendas.length === 0 ? (
                        <div className="text-xs text-gray-500 text-center py-2">
                            Nenhuma venda registrada
                        </div>
                    ) : (
                        vendas.map((venda) => (
                            <div key={venda.id} className="bg-base-100 rounded p-2">
                                {editingVenda?.id === venda.id ? (
                                    <div className="space-y-2">
                                        <div className="grid grid-cols-2 gap-2">
                                            <input
                                                type="date"
                                                value={formatDateForInput(editingVenda.data_venda)}
                                                onChange={(e) => setEditingVenda({...editingVenda, data_venda: e.target.value})}
                                                className="input input-xs input-bordered"
                                            />
                                            <input
                                                type="text"
                                                value={editingVenda.valor}
                                                onChange={(e) => setEditingVenda({...editingVenda, valor: formatCurrencyInput(e.target.value)})}
                                                className="input input-xs input-bordered"
                                            />
                                        </div>
                                        <input
                                            type="text"
                                            value={editingVenda.descricao || ''}
                                            onChange={(e) => setEditingVenda({...editingVenda, descricao: e.target.value})}
                                            placeholder="Descrição"
                                            className="input input-xs input-bordered w-full"
                                        />
                                        <div className="flex gap-2">
                                            <button
                                                onClick={handleUpdateVenda}
                                                className="btn btn-xs btn-success flex-1"
                                                disabled={isUpdatingVenda}
                                            >
                                                Salvar
                                            </button>
                                            <button
                                                onClick={() => setEditingVenda(null)}
                                                className="btn btn-xs btn-outline"
                                            >
                                                Cancelar
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex items-center justify-between">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2">
                                                <FaCalendarAlt className="text-gray-500 text-xs" />
                                                <span className="text-xs">
                                                    {new Date(venda.data_venda).toLocaleDateString('pt-BR')}
                                                </span>
                                                <span className="text-xs font-bold text-success">
                                                    R$ {typeof venda.valor === 'string' ? venda.valor : venda.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                </span>
                                            </div>
                                            {venda.descricao && (
                                                <div className="text-xs text-gray-500 mt-1">
                                                    {venda.descricao}
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex gap-1">
                                            <button
                                                onClick={() => setEditingVenda({
                                                    id: venda.id,
                                                    data_venda: venda.data_venda,
                                                    valor: typeof venda.valor === 'string' ? venda.valor : venda.valor.toString(),
                                                    descricao: venda.descricao
                                                })}
                                                className="btn btn-xs btn-ghost"
                                                title="Editar"
                                            >
                                                <FaEdit className="text-xs" />
                                            </button>
                                            <button
                                                onClick={() => handleDeleteVenda(venda.id)}
                                                className="btn btn-xs btn-ghost text-error"
                                                title="Remover"
                                                disabled={isDeletingVenda}
                                            >
                                                <FaTrash className="text-xs" />
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
