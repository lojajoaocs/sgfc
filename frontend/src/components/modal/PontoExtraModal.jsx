import React, { useState, useEffect, useCallback } from 'react';
import { FaTimes, FaExclamationTriangle } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { usePontoExtra } from '../../hooks/usePontoExtra';
import Loading from '../Loading';

export default function PontoExtraModal({
    isOpen,
    onClose,
    pontoExtraId,
    onSave,
    pontosExtrasData = [],
    lojasData = [],
    lojasLoading = false,
    canCreate = false,
    canEdit = false,
    userStoreIds = []
}) {
    const { usePontoExtraById, createPontoExtra, updatePontoExtra } = usePontoExtra();
    const { data: pontoExtraData, isLoading: isLoadingPontoExtra } = usePontoExtraById(pontoExtraId);

    const [formData, setFormData] = useState({ nome: '', loja_id: '', ativo: true });
    const [originalData, setOriginalData] = useState(null);
    const [nameExists, setNameExists] = useState(false);
    const [filteredLojas, setFilteredLojas] = useState([]);

    // Filter stores based on user permissions
    useEffect(() => {
        if (!lojasData || lojasLoading) return;
        setFilteredLojas(userStoreIds?.length > 0
            ? lojasData.filter(loja => userStoreIds.includes(loja.id))
            : lojasData);
    }, [lojasData, lojasLoading, userStoreIds]);

    // Load data when editing
    useEffect(() => {
        if (pontoExtraData) {
            const initialData = {
                nome: pontoExtraData.nome || '',
                loja_id: pontoExtraData.loja_id || pontoExtraData.loja?.id || '',
                ativo: pontoExtraData.ativo !== undefined ? pontoExtraData.ativo : true
            };
            setFormData(initialData);
            setOriginalData(initialData);
        }
    }, [pontoExtraData]);

    // Check for duplicate names
    useEffect(() => {
        if (!pontosExtrasData?.length || !formData.nome || !formData.loja_id) {
            setNameExists(false);
            return;
        }

        setNameExists(pontosExtrasData.some(pe =>
            pe.nome.toLowerCase() === formData.nome.toLowerCase() &&
            pe.loja_id === formData.loja_id &&
            pe.id !== pontoExtraId
        ));
    }, [formData.nome, formData.loja_id, pontosExtrasData, pontoExtraId]);

    // Check if user has permission for the selected store
    const hasPermissionForStore = useCallback((storeId) =>
        !userStoreIds?.length || userStoreIds.includes(storeId),
        [userStoreIds]);

    // Check if form data has changed
    const hasChanges = () => !originalData ? true : (
        formData.nome !== originalData.nome ||
        formData.loja_id !== originalData.loja_id ||
        formData.ativo !== originalData.ativo
    );

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Permission checks
        if ((pontoExtraId && !canEdit) || (!pontoExtraId && !canCreate)) {
            toast.warning(`Você não tem permissão para ${pontoExtraId ? 'editar' : 'criar'} pontos extras`);
            return;
        }

        // Validation checks
        if (!formData.nome.trim()) {
            toast.error('Por favor, informe um nome');
            return;
        }

        if (!formData.loja_id) {
            toast.error('Por favor, selecione uma loja');
            return;
        }

        if (!hasPermissionForStore(formData.loja_id)) {
            toast.error('Você não tem permissão para criar/editar pontos extras nesta loja');
            return;
        }

        if (nameExists) {
            toast.error('Já existe um Ponto Extra com este nome nesta loja. Por favor, escolha outro nome.');
            return;
        }

        try {
            if (pontoExtraId) {
                if (!hasChanges()) {
                    toast.info('Nenhuma alteração detectada');
                    onSave();
                    return;
                }
                await updatePontoExtra({ id: pontoExtraId, ...formData });
            } else {
                await createPontoExtra(formData);
            }
            toast.success(`Ponto extra ${pontoExtraId ? 'atualizado' : 'criado'} com sucesso`);
            onSave();
        } catch (error) {
            toast.error(error?.message || 'Operação falhou');
        }
    };

    // UI state variables
    const hasAvailableStores = filteredLojas.length > 0;
    const showPermissionWarning = (pontoExtraId && !canEdit) || (!pontoExtraId && !canCreate);
    const isFormDisabled = showPermissionWarning;

    return (
        <dialog open={isOpen} className="modal modal-bottom sm:modal-middle">
            <div className="modal-box max-w-md p-4 bg-base-100 rounded-lg shadow-xl">
                <div className="flex justify-between items-center border-b border-base-200 pb-2">
                    <h3 className="text-xl font-bold">{pontoExtraId ? 'Editar' : 'Novo'} Ponto Extra</h3>
                    <button onClick={onClose} className="btn btn-circle btn-ghost btn-sm">
                        <FaTimes className="w-4 h-4" />
                    </button>
                </div>

                {isLoadingPontoExtra && pontoExtraId ? (
                    <div className="flex justify-center items-center h-32"><Loading /></div>
                ) : !hasAvailableStores && !pontoExtraId ? (
                    <div className="alert alert-warning mt-4 text-sm">
                        <FaExclamationTriangle className="w-4 h-4" />
                        <span>Você não tem permissão para criar pontos extras em nenhuma loja.</span>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                        {showPermissionWarning && (
                            <div className="alert alert-warning p-2 text-xs">
                                <FaExclamationTriangle className="w-3 h-3 mr-1" />
                                <span>Você não tem permissão para {pontoExtraId ? 'editar' : 'criar'} pontos extras.</span>
                            </div>
                        )}

                        <div>
                            <label className="label py-0">
                                <span className="label-text text-sm">Nome*</span>
                            </label>
                            <input
                                type="text"
                                value={formData.nome}
                                onChange={(e) => setFormData(prev => ({ ...prev, nome: e.target.value }))}
                                className={`input input-bordered input-sm w-full ${nameExists && formData.nome.length >= 3 ? 'input-error' : ''}`}
                                placeholder="Nome do ponto extra"
                                disabled={isFormDisabled}
                                required
                            />
                            {nameExists && formData.nome.length >= 3 && (
                                <label className="label py-0">
                                    <span className="label-text-alt text-error text-xs flex items-center">
                                        <FaExclamationTriangle className="mr-1 w-3 h-3" />
                                        Nome já cadastrado
                                    </span>
                                </label>
                            )}
                        </div>

                        <div>
                            <label className="label py-0">
                                <span className="label-text text-sm">Loja*</span>
                            </label>
                            {lojasLoading ? (
                                <div className="py-1"><Loading size="sm" /></div>
                            ) : filteredLojas.length === 0 ? (
                                <div className="text-xs text-warning flex items-center">
                                    <FaExclamationTriangle className="mr-1 w-3 h-3" />
                                    Você não tem acesso a nenhuma loja
                                </div>
                            ) : (
                                <select
                                    value={formData.loja_id}
                                    onChange={(e) => setFormData(prev => ({ ...prev, loja_id: e.target.value }))}
                                    className="select select-bordered select-sm w-full"
                                    disabled={isFormDisabled} // Remove pontoExtraId from the condition
                                    required
                                >
                                    <option value="">Selecione uma loja</option>
                                    {filteredLojas.map(loja => (
                                        <option key={loja.id} value={loja.id}>{loja.nome}</option>
                                    ))}
                                </select>
                            )}
                        </div>

                        <div className="flex items-center gap-2 mt-2">
                            <label className="cursor-pointer label justify-start gap-2 py-0">
                                <span className="label-text text-sm">Ativo</span>
                                <input
                                    type="checkbox"
                                    checked={formData.ativo}
                                    onChange={(e) => setFormData(prev => ({ ...prev, ativo: e.target.checked }))}
                                    className="toggle toggle-primary toggle-sm"
                                    disabled={isFormDisabled}
                                />
                            </label>
                        </div>

                        <div className="flex justify-end gap-2 pt-3 border-t border-base-200 mt-3">
                            <button type="button" onClick={onClose} className="btn btn-outline btn-sm">
                                Cancelar
                            </button>
                            <button
                                type="submit"
                                className="btn btn-primary btn-sm"
                                disabled={
                                    isFormDisabled ||
                                    (pontoExtraId && !hasChanges()) ||
                                    (nameExists && formData.nome.length >= 3) ||
                                    !hasAvailableStores ||
                                    (formData.loja_id && !hasPermissionForStore(formData.loja_id))
                                }
                            >
                                {pontoExtraId ? 'Salvar' : 'Criar'}
                            </button>
                        </div>
                    </form>
                )}
            </div>
            <form method="dialog" className="modal-backdrop">
                <button onClick={onClose}>close</button>
            </form>
        </dialog>
    );
}
