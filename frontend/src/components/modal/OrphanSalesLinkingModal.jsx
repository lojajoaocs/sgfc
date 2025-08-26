import React, { useState, useEffect } from 'react';
import { FaTimes, FaSave, FaLink, FaCalendarAlt, FaMoneyBillWave, FaExclamationTriangle, FaCheckCircle } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { errorToastObject } from '../../utils/toastObject';
import Loading from '../Loading';
import { instance } from '../../services/axios';

export default function OrphanSalesLinkingModal({
    isOpen,
    onClose,
    metaIndividual,
    colaboradorId,
    onLinkingComplete
}) {
    const [orphanSales, setOrphanSales] = useState([]);
    const [overlappingMetas, setOverlappingMetas] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isLinking, setIsLinking] = useState(false);
    const [selectedSales, setSelectedSales] = useState({});
    const [linkingStrategy, setLinkingStrategy] = useState('all-to-new'); // 'all-to-new', 'individual-choice', 'skip'

    // Buscar vendas órfãs quando modal abre
    useEffect(() => {
        if (isOpen && metaIndividual && colaboradorId) {
            fetchOrphanSales();
        }
    }, [isOpen, metaIndividual, colaboradorId]);

    const fetchOrphanSales = async () => {
        setIsLoading(true);
        try {
            const response = await instance.post('/api/orphan-sales/check-in-period', {
                colaboradorId,
                dataInicial: metaIndividual.data_inicial,
                dataFinal: metaIndividual.data_final,
                excludeMetaIndividualId: metaIndividual.id
            });

            if (response.data.hasOrphanSales) {
                setOrphanSales(response.data.orphanSales);
                setOverlappingMetas(response.data.overlappingMetas || []);
                
                // Inicializar seleção - todas as vendas selecionadas por padrão
                const initialSelection = {};
                response.data.orphanSales.forEach(sale => {
                    initialSelection[sale.id] = metaIndividual.id; // Vincular à nova meta por padrão
                });
                setSelectedSales(initialSelection);
            } else {
                // Não há vendas órfãs, fechar modal
                onClose();
            }
        } catch (error) {
            console.error('Error fetching orphan sales:', error);
            toast.error('Erro ao buscar vendas órfãs', errorToastObject);
            onClose();
        } finally {
            setIsLoading(false);
        }
    };

    const handleLinkSales = async () => {
        setIsLinking(true);
        try {
            if (linkingStrategy === 'skip') {
                toast.info('Vinculação de vendas órfãs ignorada');
                onClose();
                return;
            }

            if (linkingStrategy === 'all-to-new') {
                // Vincular todas as vendas à nova meta
                const salesIds = orphanSales.map(sale => sale.id);
                
                await instance.post('/api/orphan-sales/link-to-meta', {
                    colaboradorId,
                    metaIndividualId: metaIndividual.id,
                    salesIds,
                    dataInicial: metaIndividual.data_inicial,
                    dataFinal: metaIndividual.data_final
                });

                toast.success(`${salesIds.length} vendas órfãs vinculadas com sucesso!`);
            } else if (linkingStrategy === 'individual-choice') {
                // Processar cada venda individualmente
                const linkingPromises = Object.entries(selectedSales)
                    .filter(([saleId, metaId]) => metaId && metaId !== 'unlink')
                    .map(([saleId, metaId]) => 
                        instance.post('/api/orphan-sales/link-to-meta', {
                            colaboradorId,
                            metaIndividualId: metaId,
                            salesIds: [saleId],
                            dataInicial: metaIndividual.data_inicial,
                            dataFinal: metaIndividual.data_final
                        })
                    );

                await Promise.all(linkingPromises);
                toast.success('Vendas órfãs vinculadas conforme seleção!');
            }

            if (onLinkingComplete) {
                onLinkingComplete();
            }
            onClose();
        } catch (error) {
            console.error('Error linking orphan sales:', error);
            toast.error('Erro ao vincular vendas órfãs', errorToastObject);
        } finally {
            setIsLinking(false);
        }
    };

    const handleSaleSelection = (saleId, metaId) => {
        setSelectedSales(prev => ({
            ...prev,
            [saleId]: metaId
        }));
    };

    const getTotalValueForMeta = (metaId) => {
        return orphanSales
            .filter(sale => selectedSales[sale.id] === metaId)
            .reduce((sum, sale) => sum + sale.valor_cents, 0);
    };

    if (!isOpen) return null;

    return (
        <dialog open={isOpen} className="modal modal-middle">
            <div className="modal-box max-w-2xl mx-4 my-8 max-h-[90vh] overflow-y-auto">
                <div className="p-3">
                    <div className="flex justify-between items-center mb-3">
                        <h3 className="text-base font-bold flex items-center gap-2">
                            <FaLink className="text-primary" />
                            Vendas Órfãs Encontradas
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
                        <div className="space-y-4">
                            {/* Informações da Meta */}
                            <div className="bg-base-200 rounded-lg p-3">
                                <h4 className="text-sm font-bold mb-2">📋 Meta Criada:</h4>
                                <div className="text-xs space-y-1">
                                    <div><strong>Nome:</strong> {metaIndividual.meta?.nome}</div>
                                    <div><strong>Período:</strong> {metaIndividual.data_inicial} a {metaIndividual.data_final}</div>
                                    <div><strong>Valor:</strong> R$ {metaIndividual.valor_meta}</div>
                                </div>
                            </div>

                            {/* Vendas Órfãs Encontradas */}
                            <div className="bg-warning bg-opacity-10 rounded-lg p-3 border border-warning">
                                <div className="flex items-center gap-2 mb-2">
                                    <FaExclamationTriangle className="text-warning" />
                                    <h4 className="text-sm font-bold">
                                        {orphanSales.length} Vendas Órfãs no Período
                                    </h4>
                                </div>
                                <div className="text-xs text-gray-600 mb-3">
                                    Essas vendas foram cadastradas sem meta vinculada. Como deseja proceder?
                                </div>

                                {/* Estratégia de Vinculação */}
                                <div className="space-y-2 mb-4">
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="radio"
                                            name="linkingStrategy"
                                            value="all-to-new"
                                            checked={linkingStrategy === 'all-to-new'}
                                            onChange={(e) => setLinkingStrategy(e.target.value)}
                                            className="radio radio-xs radio-primary"
                                        />
                                        <span className="text-xs">🔗 Vincular todas à nova meta</span>
                                    </label>
                                    
                                    {overlappingMetas.length > 0 && (
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="radio"
                                                name="linkingStrategy"
                                                value="individual-choice"
                                                checked={linkingStrategy === 'individual-choice'}
                                                onChange={(e) => setLinkingStrategy(e.target.value)}
                                                className="radio radio-xs radio-warning"
                                            />
                                            <span className="text-xs">⚙️ Escolher individualmente</span>
                                        </label>
                                    )}
                                    
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="radio"
                                            name="linkingStrategy"
                                            value="skip"
                                            checked={linkingStrategy === 'skip'}
                                            onChange={(e) => setLinkingStrategy(e.target.value)}
                                            className="radio radio-xs radio-ghost"
                                        />
                                        <span className="text-xs">⏭️ Não vincular agora</span>
                                    </label>
                                </div>

                                {/* Lista de Vendas Órfãs */}
                                <div className="space-y-2">
                                    {orphanSales.map(sale => (
                                        <div key={sale.id} className="bg-base-100 rounded p-2 border">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-3">
                                                    <FaCalendarAlt className="text-gray-500 text-xs" />
                                                    <span className="text-xs">
                                                        {new Date(sale.data_venda).toLocaleDateString('pt-BR')}
                                                    </span>
                                                    <FaMoneyBillWave className="text-success text-xs" />
                                                    <span className="text-xs font-bold text-success">
                                                        R$ {sale.valor}
                                                    </span>
                                                    {sale.descricao && (
                                                        <span className="text-xs text-gray-500">
                                                            - {sale.descricao}
                                                        </span>
                                                    )}
                                                </div>

                                                {/* Seleção Individual */}
                                                {linkingStrategy === 'individual-choice' && (
                                                    <select
                                                        value={selectedSales[sale.id] || ''}
                                                        onChange={(e) => handleSaleSelection(sale.id, e.target.value)}
                                                        className="select select-xs select-bordered"
                                                    >
                                                        <option value="">Não vincular</option>
                                                        <option value={metaIndividual.id}>
                                                            📋 {metaIndividual.meta?.nome} (Nova)
                                                        </option>
                                                        {overlappingMetas.map(meta => (
                                                            <option key={meta.id} value={meta.id}>
                                                                📅 {meta.metaName}
                                                            </option>
                                                        ))}
                                                    </select>
                                                )}

                                                {/* Indicador de Vinculação */}
                                                {linkingStrategy === 'all-to-new' && (
                                                    <div className="flex items-center gap-1 text-xs text-success">
                                                        <FaCheckCircle />
                                                        Será vinculada
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* Metas Sobrepostas */}
                                {overlappingMetas.length > 0 && (
                                    <div className="mt-4 bg-info bg-opacity-10 rounded p-2 border border-info">
                                        <h5 className="text-xs font-bold mb-2 flex items-center gap-1">
                                            <FaExclamationTriangle className="text-info" />
                                            Metas com Períodos Sobrepostos:
                                        </h5>
                                        <div className="space-y-1">
                                            {overlappingMetas.map(meta => (
                                                <div key={meta.id} className="text-xs">
                                                    📅 <strong>{meta.metaName}</strong> - {meta.dataInicial} a {meta.dataFinal}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Resumo da Vinculação */}
                                {linkingStrategy === 'individual-choice' && (
                                    <div className="mt-4 bg-base-200 rounded p-2">
                                        <h5 className="text-xs font-bold mb-2">📊 Resumo da Vinculação:</h5>
                                        <div className="space-y-1">
                                            <div className="text-xs">
                                                💰 Nova Meta: R$ {(getTotalValueForMeta(metaIndividual.id) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                            </div>
                                            {overlappingMetas.map(meta => {
                                                const value = getTotalValueForMeta(meta.id);
                                                if (value > 0) {
                                                    return (
                                                        <div key={meta.id} className="text-xs">
                                                            📈 {meta.metaName}: R$ {(value / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                        </div>
                                                    );
                                                }
                                                return null;
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Botões de Ação */}
                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="btn btn-xs btn-outline"
                                    disabled={isLinking}
                                >
                                    Cancelar
                                </button>
                                <button
                                    onClick={handleLinkSales}
                                    className="btn btn-xs btn-primary"
                                    disabled={isLinking}
                                >
                                    <FaSave className="mr-1" />
                                    {isLinking ? 'Vinculando...' : 'Confirmar Vinculação'}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <form method="dialog" className="modal-backdrop">
                <button onClick={onClose}>close</button>
            </form>
        </dialog>
    );
}
