import React, { useState, useEffect } from 'react';
import { FaTimes, FaSave, FaStore, FaMoneyBillWave, FaChartPie, FaExclamationTriangle, FaSpinner, FaPlus } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { errorToastObject } from '../../utils/toastObject';
import Loading from '../Loading';
import { formatCurrencyInput } from '../../utils/formattDateCurrency';
import { useMetaIndividualValidation } from '../../hooks/useMetaIndividualValidation';
import { usePermissions } from '../../hooks/usePermissions';
import MetaIndividualModal from './MetaIndividualModal';
import { useCreateVendaIndividual } from '../../hooks/useMetaIndividualVendas';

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
    metasIndividuais = []
}) {
    const { checkPermission } = usePermissions();
    const isAdmin = checkPermission(['ADMIN']);
    

    
    // Hook para criar vendas (órfãs ou com meta)
    const { createVenda, isCreating } = useCreateVendaIndividual();
    

    


    // Form state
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
    
    // State for MetaIndividualModal
    const [isMetaIndividualModalOpen, setIsMetaIndividualModalOpen] = useState(false);

    
    // Verificar se está carregando dados
    const isFormLoading = isLoading || isCreating;




    // Get meta_id from selected meta individual for validation
    const selectedMetaIndividual = metasIndividuais?.find(meta => meta.id === formData.meta_individual_id);
    
    // Validation hook for integrity control (only if meta individual is selected and not orphan)
    const { validateValue, validationData } = useMetaIndividualValidation(
        formData.meta_individual_id !== 'orphan' ? selectedMetaIndividual?.meta_id : null,
        null // Not excluding any existing sale for new entries
    );

    // Reset form when modal opens or load existing venda data
    useEffect(() => {
        if (isOpen) {
            if (vendaId && vendaData) {
                // Editing existing venda - load data from prop
                setFormData({
                    meta_individual_id: vendaData.meta_individual_id || 'orphan', // Se null, é órfã
                    colaborador_id: vendaData.meta_individual?.colaborador_id || vendaData.colaborador_id || currentUser?.id || '',
                    loja_id: vendaData.meta_individual?.meta?.loja_campanha?.loja?.id || currentUser?.colaboradores?.[0]?.loja_id || '',
                    data_venda: vendaData.data_venda?.split('T')[0] || new Date().toISOString().split('T')[0],
                    valor: vendaData.valor || '',
                    descricao: vendaData.descricao || ''
                });
            } else {
                // Creating new venda - reset form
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



    const handleChange = (e) => {
        const { name, value } = e.target;
        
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
            
            // Reset quando colaborador mudar
            if (name === 'colaborador_id') {
                setFormData(prev => ({
                    ...prev,
                    meta_individual_id: ''
                }));
            }
        }
        
        // Clear error when user starts typing
        if (errors[name]) {
            setErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const validateForm = () => {
        const newErrors = {};

        if (!formData.meta_individual_id) {
            newErrors.meta_individual_id = 'Meta individual é obrigatória';
        } else if (formData.meta_individual_id === 'orphan') {
            // Vendas órfãs são válidas, não precisam de meta_individual_id
            // No backend, salvar com meta_individual_id = null
        }

        if (!formData.colaborador_id) {
            newErrors.colaborador_id = 'Colaborador é obrigatório';
        }

        if (!formData.data_venda) {
            newErrors.data_venda = 'Data da venda é obrigatória';
        }

        if (!formData.valor || parseFloat(formData.valor.replace(/[^\d,]/g, '').replace(',', '.')) <= 0) {
            newErrors.valor = 'Valor deve ser maior que zero';
        } else if (validateValue) {
            // Validate against store revenue
            const valor = parseFloat(formData.valor.replace(/[^\d,]/g, '').replace(',', '.'));
            const validation = validateValue(valor);
            if (!validation.isValid) {
                newErrors.valor = validation.message;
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
            // Preparar dados para API
            const vendaData = {
                meta_individual_id: formData.meta_individual_id === 'orphan' ? null : formData.meta_individual_id,
                colaborador_id: formData.colaborador_id,
                data_venda: formData.data_venda,
                valor: formData.valor.replace(/[^\d,]/g, '').replace(',', '.'), // Converter para número
                descricao: formData.descricao || null
            };

            // Usar hook seguindo padrão do sistema
            await createVenda(vendaData);
            // Toast já é exibido pelo hook
            onClose();
        } catch (error) {
            console.error('Erro ao salvar venda:', error);
            toast.error(error.response?.data?.message || 'Erro ao salvar venda', errorToastObject);
        } finally {
            setIsLoading(false);
        }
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
                            {/* Loja Selection - Primeiro */}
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

                            {/* Colaborador Selection - Segundo */}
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

                            {/* Meta Individual Selection - Terceiro, filtrado pelo colaborador */}
                            <div className="form-control">
                                <label className="label py-0">
                                    <span className="label-text text-xs">Meta Individual*</span>
                                </label>
                                <select
                                    name="meta_individual_id"
                                    value={formData.meta_individual_id}
                                    onChange={handleChange}
                                    className={`select select-bordered select-xs w-full ${errors.meta_individual_id ? 'select-error' : ''}`}
                                    disabled={!formData.colaborador_id}
                                >
                                    <option value="">
                                        {!formData.colaborador_id ? 'Selecione um colaborador primeiro' : 'Selecione a meta'}
                                    </option>
                                    {/* Mostrar metas do colaborador */}
                                    {formData.colaborador_id && metasIndividuais?.filter(meta => 
                                        meta.colaborador_id === formData.colaborador_id && meta.ativo
                                    ).map(meta => (
                                        <option key={meta.id} value={meta.id}>
                                            {meta.meta?.nome || 'Meta sem nome'}
                                        </option>
                                    ))}
                                    
                                    {/* Opção órfã sempre disponível */}
                                    {formData.colaborador_id && (
                                        <option value="orphan" className="text-warning">
                                            🔄 Venda Órfã (sem meta)
                                        </option>
                                    )}
                                </select>
                                {errors.meta_individual_id && <span className="text-error text-xs mt-1">{errors.meta_individual_id}</span>}
                                
                                {/* Nova Meta Individual Button */}
                                {formData.colaborador_id && (
                                    <div className="mt-1">
                                        <button
                                            type="button"
                                            onClick={() => setIsMetaIndividualModalOpen(true)}
                                            className="btn btn-xs btn-soft btn-primary"
                                            title="Criar nova meta individual"
                                        >
                                            <FaPlus size={8} />
                                            Nova Meta Individual
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Aviso sobre vendas órfãs */}
                            {formData.meta_individual_id === 'orphan' && (
                                <div className="alert alert-warning py-2">
                                    <div className="flex items-center gap-2">
                                        <FaExclamationTriangle className="text-xs" />
                                        <div className="text-xs">
                                            <strong>Venda Órfã:</strong> Esta venda será cadastrada sem meta vinculada. 
                                            Poderá ser vinculada posteriormente quando uma meta for criada para o período.
                                        </div>
                                    </div>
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
                                    
                                    {/* Status das metas para a data */}
                                    {formData.data_venda && formData.colaborador_id && (
                                        <div className="text-xs mt-1">
                                            {availableMetasIndividuais.length > 0 ? (
                                                <span className="text-success">✅ {availableMetasIndividuais.length} meta(s) válida(s) nesta data</span>
                                            ) : (
                                                (() => {
                                                // Verificar se colaborador tem metas em geral
                                            const todasMetasDoColaborador = allMetasIndividuais?.filter(meta => 
                                            meta.colaborador_id === formData.colaborador_id && meta.ativo === true
                                            ) || [];
                                        
                                            return todasMetasDoColaborador.length > 0 ? (
                                            <span className="text-warning">⚠️ Colaborador não tem meta ativa nesta data</span>
                                            ) : (
                                                <span className="text-error">❌ Colaborador não possui metas cadastradas</span>
                                        );
                                        })()
                                        )}
                                        </div>
                                     )}
                                    
                                    
                                </div>

                                {/* Valor */}
                                <div className="form-control">
                                    <label className="label py-0">
                                        <span className="label-text text-xs">Valor*</span>
                                    </label>
                                    <div className="relative">
                                        <span className="absolute left-2 top-1/2 transform -translate-y-1/2 text-xs">R$</span>
                                        <input
                                            type="text"
                                            name="valor"
                                            value={formData.valor}
                                            onChange={handleChange}
                                            className={`input input-bordered input-xs w-full pl-6 ${errors.valor ? 'input-error' : ''}`}
                                            placeholder="0,00"
                                        />
                                    </div>
                                    {errors.valor && <span className="text-error text-xs mt-1">{errors.valor}</span>}
                                </div>
                            </div>

                            {/* Descrição */}
                            <div className="form-control">
                                <label className="label py-0">
                                    <span className="label-text text-xs">Descrição</span>
                                </label>
                                <input
                                    type="text"
                                    name="descricao"
                                    value={formData.descricao}
                                    onChange={handleChange}
                                    className="input input-bordered input-xs w-full"
                                    placeholder="Descrição da venda (opcional)"
                                />
                            </div>



                            {/* Revenue Control Panel - ADMIN Only */}
                            {isAdmin && validationData && formData.meta_individual_id && (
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
                                                    R$ {validationData.storeRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                </span>
                                            </div>
                                            
                                            <div className="flex items-center justify-between py-1">
                                                <div className="flex items-center gap-2">
                                                    <FaChartPie className="text-info text-xs" />
                                                    <span className="text-xs">Total Distribuído:</span>
                                                </div>
                                                <span className="text-xs font-bold text-info">
                                                    R$ {(validationData.totalDistributed || validationData.currentSum).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                </span>
                                            </div>
                                            
                                            <div className="flex items-center justify-between py-1">
                                                <div className="flex items-center gap-2">
                                                    <FaMoneyBillWave className="text-warning text-xs" />
                                                    <span className="text-xs">Disponível:</span>
                                                </div>
                                                <span className="text-xs font-bold text-warning">
                                                    R$ {validationData.availableRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                </span>
                                            </div>
                                        </div>
                                        
                                        <div className="text-xs text-gray-500 mt-2 text-center border-t border-base-300 pt-2">
                                            📅 {validationData.period}
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="flex justify-end gap-2 mt-4">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="btn btn-xs btn-outline"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    className="btn btn-xs btn-primary"
                                    disabled={isLoading}
                                >
                                    <FaSave className="mr-1" />
                                    {isLoading ? 'Salvando...' : 'Salvar'}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
            
            <form method="dialog" className="modal-backdrop">
                <button onClick={onClose}>close</button>
            </form>
            
            {/* MetaIndividualModal */}
            {isMetaIndividualModalOpen && (
                <MetaIndividualModal
                    isOpen={isMetaIndividualModalOpen}
                    onClose={() => setIsMetaIndividualModalOpen(false)}
                    metaIndividualId={null}
                    onSave={() => {
                        setIsMetaIndividualModalOpen(false);
                        toast.success('Meta individual criada com sucesso!');
                    }}
                    colaboradores={colaboradores}
                    metas={[]} // Pass empty for now, modal will fetch internally
                    metasIndividuais={metasIndividuais}
                    currentUser={currentUser}
                    canEditSelf={true}
                    canEditOthers={canInsertForAll}
                />
            )}
        </dialog>
    );
}
