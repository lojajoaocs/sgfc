import React, { useState, useEffect } from 'react';
import { FaTimes, FaSave, FaStore, FaMoneyBillWave, FaChartPie, FaExclamationTriangle, FaPlus } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { errorToastObject } from '../../utils/toastObject';
import Loading from '../Loading';
import { formatCurrencyInput } from '../../utils/formattDateCurrency';
import { useMetaIndividualValidation } from '../../hooks/useMetaIndividualValidation';
import { useCreateVendaIndividual, useUpdateVendaIndividual } from '../../hooks/useMetaIndividualVendas';
import { useMetas } from '../../hooks/useMetas';
import MetaIndividualModal from './MetaIndividualModal';

export default function HistoricoVendasIndividualModal({
    isOpen,
    onClose,
    vendaId,
    vendaData,
    currentUser,
    canInsertForAll,
    canInsertAllLojas,
    colaboradores,
    lojas,
    metasIndividuais = [],
    onMetasIndividuaisRefresh
}) {
    const { createVenda, isCreating } = useCreateVendaIndividual();
    const { updateVenda, isUpdating } = useUpdateVendaIndividual();
    const { metas } = useMetas();
    const isAdmin = true; // Para mostrar o painel
    
    // State for Meta Individual Modal
    const [isMetaModalOpen, setIsMetaModalOpen] = useState(false);
    
    const [formData, setFormData] = useState({
        meta_individual_id: '',
        colaborador_id: currentUser?.id || '',
        loja_id: currentUser?.colaboradores?.[0]?.loja_id || '',
        data_venda: new Date().toISOString().split('T')[0],
        valor: '',
        descricao: ''
    });

    const [errors, setErrors] = useState({});
    const [isLoading, setIsLoading] = useState(false);
    const isFormLoading = isLoading || isCreating || isUpdating;

    // Get selected meta for validation
    const selectedMetaIndividual = metasIndividuais?.find(meta => meta.id === formData.meta_individual_id);
    
    // Validation hook for integrity control
    const {validationData, refetch: refetchValidation } = useMetaIndividualValidation(
        formData.meta_individual_id !== 'orphan' ? selectedMetaIndividual?.meta_id : null,
        vendaId // Pass vendaId to exclude from validation when editing
    );

    // Debug validation data
    console.log('🔍 Validation data:', {
        metaId: selectedMetaIndividual?.meta_id,
        formMetaId: formData.meta_individual_id,
        validationData,
        selectedMeta: selectedMetaIndividual
    });

    // Load venda data when editing
    useEffect(() => {
        if (isOpen) {
            if (vendaId && vendaData) {
                setFormData({
                    meta_individual_id: vendaData.meta_individual_id || 'orphan',
                    colaborador_id: vendaData.meta_individual?.colaborador_id || vendaData.colaborador_id || currentUser?.id || '',
                    loja_id: vendaData.loja_id || vendaData.meta_individual?.meta?.loja_campanha?.loja?.id || currentUser?.colaboradores?.[0]?.loja_id || '',
                    data_venda: vendaData.data_venda?.split('T')[0] || new Date().toISOString().split('T')[0],
                    valor: vendaData.valor || '',
                    descricao: vendaData.descricao || ''
                });
            } else {
                setFormData({
                    meta_individual_id: '',
                    colaborador_id: currentUser?.id || '',
                    loja_id: currentUser?.colaboradores?.[0]?.loja_id || '',
                    data_venda: new Date().toISOString().split('T')[0],
                    valor: '',
                    descricao: ''
                });
            }
            setErrors({});
        }
    }, [isOpen, vendaId, vendaData, currentUser]);

    // Clear meta when changing to collaborator without metas
    useEffect(() => {
        if (formData.colaborador_id && metasIndividuais) {
            const metasDoColaborador = metasIndividuais.filter(meta => 
                meta.colaborador_id === formData.colaborador_id && meta.ativo
            );
            
            // Se colaborador não tem metas, limpar seleção
            if (metasDoColaborador.length === 0 && formData.meta_individual_id && formData.meta_individual_id !== 'orphan') {
                setFormData(prev => ({
                    ...prev,
                    meta_individual_id: ''
                }));
            }
        }
    }, [formData.colaborador_id, metasIndividuais, formData.meta_individual_id]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        
        // Clear validation errors when changing colaborador or meta
        if (name === 'colaborador_id' || name === 'meta_individual_id') {
            setErrors(prev => ({
                ...prev,
                meta_individual_id: ''
            }));
        }
        
        if (name === 'valor') {
            setFormData(prev => ({
                ...prev,
                [name]: formatCurrencyInput(value)
            }));
        } else {
            setFormData(prev => ({
                ...prev,
                [name]: value
            }));
        }
        
        if (errors[name]) {
            setErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const validateForm = () => {
        const newErrors = {};

        if (!formData.colaborador_id) {
            newErrors.colaborador_id = 'Colaborador é obrigatório';
        }

        if (!formData.data_venda) {
            newErrors.data_venda = 'Data da venda é obrigatória';
        }

        if (!formData.valor || formData.valor === '0,00') {
            newErrors.valor = 'Valor é obrigatório';
        }

        if (canInsertAllLojas && !formData.loja_id) {
            newErrors.loja_id = 'Loja é obrigatória';
        }

        // Validar se meta é válida para a data (se não for órfã)
        if (formData.meta_individual_id && formData.meta_individual_id !== 'orphan' && formData.data_venda) {
            const meta = metasIndividuais?.find(m => m.id === formData.meta_individual_id);
            if (meta) {
                const dataVenda = formData.data_venda;
                const dataInicial = meta.data_inicial.split('T')[0];
                const dataFinal = meta.data_final.split('T')[0];
                
                if (dataVenda < dataInicial) {
                    newErrors.meta_individual_id = 'Meta é futura para esta data';
                } else if (dataVenda > dataFinal) {
                    newErrors.meta_individual_id = 'Meta está vencida para esta data';
                }
            }
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        setIsLoading(true);
        
        try {
            const vendaData = {
                meta_individual_id: formData.meta_individual_id === 'orphan' ? null : formData.meta_individual_id,
                colaborador_id: formData.colaborador_id,
                loja_id: formData.loja_id,
                data_venda: formData.data_venda,
                valor: formData.valor.replace(/[^\d,]/g, '').replace(',', '.'),
                descricao: formData.descricao || null
            };

            if (vendaId) {
                // Update existing venda
                await updateVenda({ vendaId, vendaData });
                // Refresh validation data after update
                if (refetchValidation) {
                    await refetchValidation();
                }
            } else {
                // Create new venda
                await createVenda(vendaData);
            }
            onClose();
        } catch (error) {
            console.error('Erro ao salvar venda:', error);
            toast.error(error.response?.data?.message || 'Erro ao salvar venda', errorToastObject);
        } finally {
            setIsLoading(false);
        }
    };

    // Handle Meta Modal
    const handleOpenMetaModal = () => {
        setIsMetaModalOpen(true);
    };

    const handleCloseMetaModal = () => {
        setIsMetaModalOpen(false);
    };

    const handleSaveMetaIndividual = () => {
        setIsMetaModalOpen(false);
        // Trigger refresh of metasIndividuais list
        if (onMetasIndividuaisRefresh) {
            onMetasIndividuaisRefresh();
        }
        toast.success('Meta Individual criada com sucesso!');
    };

    if (!isOpen) return null;

    return (
        <dialog open={isOpen} className="modal modal-middle">
            <div className="modal-box max-w-sm mx-4 my-8 max-h-[90vh] overflow-y-auto">
                <div className="p-3">
                    <div className="flex justify-between items-center mb-3">
                        <h3 className="text-base font-bold">
                            {vendaId ? 'Editar Venda' : 'Nova Venda'}
                        </h3>
                        <button
                            onClick={onClose}
                            className="btn btn-xs btn-circle btn-ghost"
                        >
                            <FaTimes />
                        </button>
                    </div>

                    {isFormLoading ? (
                        <Loading />
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-2">
                            {/* Loja Selection */}
                            {canInsertAllLojas && (
                                <div className="form-control">
                                    <label className="label py-0">
                                        <span className="label-text text-xs">Loja*</span>
                                    </label>
                                    <select
                                        name="loja_id"
                                        value={formData.loja_id}
                                        onChange={handleChange}
                                        className={`select select-bordered select-xs w-full ${errors.loja_id ? 'select-error' : ''}`}
                                    >
                                        <option value="">Selecione a loja</option>
                                        {lojas.map(loja => (
                                            <option key={loja.id} value={loja.id}>
                                                {loja.nome}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.loja_id && <span className="text-error text-xs mt-1">{errors.loja_id}</span>}
                                </div>
                            )}

                            {/* Colaborador Selection */}
                            {(canInsertForAll || canInsertAllLojas) && (
                                <div className="form-control">
                                    <label className="label py-0">
                                        <span className="label-text text-xs">Colaborador*</span>
                                    </label>
                                    <select
                                        name="colaborador_id"
                                        value={formData.colaborador_id}
                                        onChange={handleChange}
                                        className={`select select-bordered select-xs w-full ${errors.colaborador_id ? 'select-error' : ''}`}
                                    >
                                        <option value="">Selecione o colaborador</option>
                                        {colaboradores
                                            .filter(colaborador => 
                                                !formData.loja_id || 
                                                colaborador.colaboradores?.[0]?.loja_id === formData.loja_id
                                            )
                                            .map(colaborador => (
                                                <option key={colaborador.id} value={colaborador.id}>
                                                    {colaborador.username}
                                                </option>
                                            ))}
                                    </select>
                                    {errors.colaborador_id && <span className="text-error text-xs mt-1">{errors.colaborador_id}</span>}
                                </div>
                            )}

                            {/* Meta Individual Selection */}
                            <div className="form-control">
                                <label className="label py-0">
                                    <span className="label-text text-xs">Meta Individual</span>
                                </label>
                                <select
                                    name="meta_individual_id"
                                    value={formData.meta_individual_id}
                                    onChange={handleChange}
                                    className="select select-bordered select-xs w-full"
                                >
                                    <option value="">
                                        {!formData.colaborador_id ? 'Selecione um colaborador primeiro' : 'Selecione a meta'}
                                    </option>
                                    
                                    {/* Metas do colaborador com validação de data */}
                                    {formData.colaborador_id && (() => {
                                        const metasDoColaborador = metasIndividuais?.filter(meta => 
                                            meta.colaborador_id === formData.colaborador_id && meta.ativo
                                        ) || [];

                                        if (metasDoColaborador.length === 0) {
                                            return (
                                                <option value="" disabled>
                                                    ⚠️ Colaborador não possui metas cadastradas
                                                </option>
                                            );
                                        }

                                        const metasValidas = [];
                                        const metasInvalidas = [];

                                        metasDoColaborador.forEach(meta => {
                                            if (formData.data_venda) {
                                                const dataVenda = formData.data_venda;
                                                const dataInicial = meta.data_inicial.split('T')[0];
                                                const dataFinal = meta.data_final.split('T')[0];
                                                const isValid = dataVenda >= dataInicial && dataVenda <= dataFinal;
                                                
                                                if (isValid) {
                                                    metasValidas.push(meta);
                                                } else {
                                                // Only show metas from previous month or next month to limit list size
                                                const metaDate = new Date(meta.data_inicial);
                                                const vendaDate = new Date(dataVenda);
                                                
                                                // Calculate the difference in months correctly considering year transitions
                                                const metaYear = metaDate.getFullYear();
                                                const metaMonth = metaDate.getMonth();
                                                const vendaYear = vendaDate.getFullYear();
                                                const vendaMonth = vendaDate.getMonth();
                                                
                                                    const monthsDiff = (vendaYear - metaYear) * 12 + (vendaMonth - metaMonth);
                                                     
                                                     // Show only if within 1 month range (previous or next)
                                                     if (Math.abs(monthsDiff) <= 1) {
                                                         metasInvalidas.push(meta);
                                                     }
                                                 }
                                            } else {
                                                metasValidas.push(meta);
                                            }
                                        });

                                        return [
                                            // Metas válidas (selecionáveis)
                                            ...metasValidas.map(meta => (
                                                <option key={meta.id} value={meta.id}>
                                                    {meta.meta?.nome || 'Meta sem nome'} ✅
                                                </option>
                                            )),
                                            // Metas inválidas (não selecionáveis)
                                            ...metasInvalidas.map(meta => {
                                                const dataVenda = formData.data_venda;
                                                const dataInicial = meta.data_inicial.split('T')[0];
                                                const status = dataVenda < dataInicial ? ' ⏰ (Futura)' : ' 📅 (Vencida)';
                                                
                                                return (
                                                    <option key={`invalid-${meta.id}`} value="" disabled>
                                                        {meta.meta?.nome || 'Meta sem nome'}{status}
                                                    </option>
                                                );
                                            })
                                        ];
                                    })()}
                                    
                                    {/* Opção órfã - só se não há metas válidas */}
                                    {formData.colaborador_id && formData.data_venda && (() => {
                                        const metasDoColaborador = metasIndividuais?.filter(meta => 
                                            meta.colaborador_id === formData.colaborador_id && meta.ativo
                                        ) || [];
                                        
                                        const metasValidas = metasDoColaborador.filter(meta => {
                                            const dataVenda = formData.data_venda;
                                            const dataInicial = meta.data_inicial.split('T')[0];
                                            const dataFinal = meta.data_final.split('T')[0];
                                            return dataVenda >= dataInicial && dataVenda <= dataFinal;
                                        });
                                        
                                        return metasValidas.length === 0 && (
                                            <option value="orphan" className="text-warning">
                                                🔄 Cadastrar sem meta (venda órfã)
                                            </option>
                                        );
                                    })()}
                                </select>
                                {errors.meta_individual_id && <span className="text-error text-xs mt-1">{errors.meta_individual_id}</span>}
                                
                                {/* Nova Meta Individual Button */}
                                <div className="mt-1">
                                    <button
                                        type="button"
                                        onClick={handleOpenMetaModal}
                                        className="btn btn-xs btn-soft btn-primary"
                                        title="Criar nova meta individual"
                                    >
                                        <FaPlus size={8} />
                                        Nova Meta Individual
                                    </button>
                                </div>
                            </div>

                            {/* Aviso sobre vendas órfãs */}
                            {formData.meta_individual_id === 'orphan' && (
                                <div className="alert alert-warning py-2">
                                    <div className="flex items-center gap-2">
                                        <FaExclamationTriangle className="text-xs" />
                                        <div className="text-xs">
                                            <strong>Venda Órfã:</strong> Será cadastrada sem meta vinculada.
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Status das metas para a data */}
                            {formData.data_venda && formData.colaborador_id && (
                                <div className="text-xs">
                                    {(() => {
                                        const metasDoColaborador = metasIndividuais?.filter(meta => 
                                            meta.colaborador_id === formData.colaborador_id && meta.ativo
                                        ) || [];
                                        
                                        if (metasDoColaborador.length === 0) {
                                            return <span className="text-error">❌ Colaborador não possui metas cadastradas</span>;
                                        }
                                        
                                        const metasValidas = metasDoColaborador.filter(meta => {
                                            const dataVenda = formData.data_venda;
                                            const dataInicial = meta.data_inicial.split('T')[0];
                                            const dataFinal = meta.data_final.split('T')[0];
                                            return dataVenda >= dataInicial && dataVenda <= dataFinal;
                                        });
                                        
                                        return metasValidas.length > 0 
                                            ? <span className="text-success">✅ {metasValidas.length} meta(s) válida(s) nesta data</span>
                                            : <span className="text-warning">⚠️ Colaborador não tem meta ativa nesta data</span>;
                                    })()}
                                </div>
                            )}



                            <div className="grid grid-cols-2 gap-2">
                                {/* Data da Venda */}
                                <div className="form-control">
                                    <label className="label py-0">
                                        <span className="label-text text-xs">Data da Venda*</span>
                                    </label>
                                    <input
                                        type="date"
                                        name="data_venda"
                                        value={formData.data_venda}
                                        onChange={handleChange}
                                        className={`input input-bordered input-xs w-full ${errors.data_venda ? 'input-error' : ''}`}
                                        lang="pt-BR"
                                    />
                                    {errors.data_venda && <span className="text-error text-xs mt-1">{errors.data_venda}</span>}
                                </div>

                                {/* Valor */}
                                <div className="form-control">
                                    <label className="label py-0">
                                        <span className="label-text text-xs">Valor (R$)*</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="valor"
                                        value={formData.valor}
                                        onChange={handleChange}
                                        placeholder="0,00"
                                        className={`input input-bordered input-xs w-full ${errors.valor ? 'input-error' : ''}`}
                                    />
                                    {errors.valor && <span className="text-error text-xs mt-1">{errors.valor}</span>}
                                </div>
                            </div>

                            {/* Revenue Control Panel - ADMIN Only - Estilo Original */}
                            {isAdmin && validationData && formData.meta_individual_id && 
                             formData.meta_individual_id !== 'orphan' && formData.meta_individual_id !== '' && 
                             selectedMetaIndividual && (
                                <div className="mt-3">
                                    <div className="bg-base-200 rounded-lg p-3 border border-base-300">
                                        <div className="flex items-center justify-center gap-2 mb-1">
                                            <FaExclamationTriangle className="text-warning text-xs" />
                                            <h4 className="text-xs font-bold">Controle de Integridade</h4>
                                        </div>
                                        <div className="text-center mb-2">
                                            <span className="text-xs font-semibold text-primary">🏪 {validationData.lojaName}</span>
                                        </div>
                                        
                                        <div className="space-y-2">
                                            <div className="flex items-center justify-between py-1">
                                                <div className="flex items-center gap-2">
                                                    <FaStore className="text-success text-xs" />
                                                    <span className="text-xs">Receita Total da Loja:</span>
                                                </div>
                                                <span className="text-xs font-bold text-success">
                                                    R$ {validationData.storeRevenue?.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) || '0,00'}
                                                </span>
                                            </div>
                                            
                                            <div className="flex items-center justify-between py-1">
                                                <div className="flex items-center gap-2">
                                                    <FaChartPie className="text-info text-xs" />
                                                    <span className="text-xs">Total Distribuído:</span>
                                                </div>
                                                <span className="text-xs font-bold text-info">
                                                    R$ {(validationData.totalDistributed || validationData.currentSum || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                </span>
                                            </div>
                                            
                                            <div className="flex items-center justify-between py-1">
                                                <div className="flex items-center gap-2">
                                                    <FaMoneyBillWave className="text-warning text-xs" />
                                                    <span className="text-xs">Disponível:</span>
                                                </div>
                                                <span className="text-xs font-bold text-warning">
                                                    R$ {(validationData.availableRevenue || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                </span>
                                            </div>
                                        </div>
                                        
                                        <div className="text-xs text-gray-500 mt-2 text-center border-t border-base-300 pt-2">
                                            📅 {validationData.period}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Descrição */}
                            <div className="form-control">
                                <label className="label py-0">
                                    <span className="label-text text-xs">Descrição</span>
                                </label>
                                <textarea
                                    name="descricao"
                                    value={formData.descricao}
                                    onChange={handleChange}
                                    className="textarea textarea-bordered textarea-xs w-full resize-none"
                                    rows="2"
                                    placeholder="Descrição da venda (opcional)"
                                />
                            </div>

                            {/* Buttons */}
                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="btn btn-xs btn-ghost"
                                    disabled={isFormLoading}
                                >
                                    <FaTimes className="mr-1" />
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    className="btn btn-xs btn-primary"
                                    disabled={isFormLoading}
                                >
                                    {isFormLoading ? (
                                        <span className="loading loading-spinner loading-xs"></span>
                                    ) : (
                                        <>
                                            <FaSave className="mr-1" />
                                            {vendaId ? 'Atualizar' : 'Salvar'}
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>

            <form method="dialog" className="modal-backdrop">
                <button onClick={onClose}>close</button>
            </form>
            
            {/* Meta Individual Modal */}
            <MetaIndividualModal
                isOpen={isMetaModalOpen}
                onClose={handleCloseMetaModal}
                metaIndividualId={null}
                onSave={handleSaveMetaIndividual}
                colaboradores={colaboradores}
                metas={metas}
                metasIndividuais={metasIndividuais}
                currentUser={currentUser}
                canEditSelf={true}
                canEditOthers={true}
            />
        </dialog>
    );
}
