import React, { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import {
    FaTimes,
    FaSave,
    FaMoneyBill,
    FaCreditCard,
    FaWallet,
    FaCalculator,
    FaTrash,
    FaEdit,
    FaPlus,
    FaCheck
} from 'react-icons/fa';
import { instance } from '../../services/axios';
import ConfirmationModal from './ConfirmationModal';
import Loading from '../Loading';
import { formatCurrencyInput, formatDateForBackend, formatDateForDisplay, formatDateForDateInput, formatCurrency } from '../../utils/formattDateCurrency';
import { errorToastObject } from '../../utils/toastObject';
import { useCategoriaPagamento } from '../../hooks/useCategoriaPagamento';

export default function RegistroCaixaModal({
    isOpen,
    onClose,
    registroCaixa,
    onSave,
    lojas,
    tiposPagamento = [],
    userId
}) {
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [originalData, setOriginalData] = useState(null);

    // Get categories from hook
    const { categoriasPagamento } = useCategoriaPagamento();

    // Base form data
    const [baseFormData, setBaseFormData] = useState({
        data: formatDateForDisplay(new Date()),
        loja_id: '',
        descricao: '',
        userId: userId || ''
    });

    // Payment entries list
    const [paymentEntries, setPaymentEntries] = useState([]);

    // Track which entry is being edited
    const [editingIndex, setEditingIndex] = useState(-1);

    // Debug tiposPagamento
    useEffect(() => {
        console.log('tiposPagamento:', tiposPagamento);
    }, [tiposPagamento]);

    // Helper function to format tipo pagamento enum
    const formatTipoPagamento = (tipo) => {
        if (!tipo) return '';

        // Convert SNAKE_CASE to Title Case
        return tipo
            .split('_')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
            .join(' ');
    };

    // Get payment type icon based on name
    const getPaymentIcon = (nome) => {
        const lowerName = (nome || '').toLowerCase();
        if (lowerName.includes('dinheiro')) return <FaMoneyBill className="text-success" title="Dinheiro" />;
        if (lowerName.includes('crédito') || lowerName.includes('credito')) return <FaCreditCard className="text-primary" title="Cartão de Crédito" />;
        if (lowerName.includes('débito') || lowerName.includes('debito')) return <FaCreditCard className="text-info" title="Cartão de Débito" />;
        if (lowerName.includes('pix')) return <FaWallet className="text-warning" title="PIX" />;
        return <FaWallet title="Outro Método de Pagamento" />;
    };

    // Calculate total from all payment entries
    const totalCaixa = paymentEntries.reduce((sum, entry) => sum + (parseFloat(entry.valor) || 0), 0);

    // Load registro data when editing
    useEffect(() => {
        if (isOpen && registroCaixa) {
            // Set base data
            setBaseFormData({
                id: registroCaixa.id,
                data: formatDateForDisplay(new Date(registroCaixa.data || new Date())),
                loja_id: registroCaixa.loja_id || '',
                descricao: registroCaixa.descricao || '',
                userId: userId || ''
            });

            // If we have payment records in the registroCaixa
            if (registroCaixa.pagamentos && Array.isArray(registroCaixa.pagamentos)) {
                // Map existing payment records to our format
                const existingPayments = registroCaixa.pagamentos.map(pag => {
                    const tipoPagamento = pag.tipo_pagamento || {};
                    const categoriaPagamento = pag.categoria_pagamento || {};

                    return {
                        id: pag.id,
                        tipo_pagamento_id: pag.tipo_pagamento_id,
                        tipo_pagamento_nome: tipoPagamento.descricao || formatTipoPagamento(tipoPagamento.tipo) || 'Pagamento',
                        categoria_pagamento_id: pag.categoria_pagamento_id || '',
                        categoria_pagamento_nome: categoriaPagamento.nome || '',
                        valor: pag.valor || 0,
                        displayValue: (pag.valor || 0).toLocaleString('pt-BR', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2
                        })
                    };
                });

                setPaymentEntries(existingPayments);
            }

            setOriginalData({
                ...registroCaixa,
                pagamentos: registroCaixa.pagamentos || []
            });
        } else if (isOpen) {
            // Reset for new record
            setBaseFormData({
                data: formatDateForDisplay(new Date()),
                loja_id: '',
                descricao: '',
                userId: userId || ''
            });

            // Reset payment entries
            setPaymentEntries([]);
            setEditingIndex(-1);

            setOriginalData(null);
        }
    }, [isOpen, registroCaixa, userId]);

    // Handle base form data changes
    const handleBaseChange = (e) => {
        const { name, value, type } = e.target;

        if (name === 'data' && type === 'date') {
            // Date handling
            if (value) {
                const [year, month, day] = value.split('-');
                const formattedDate = `${day}-${month}-${year}`;
                setBaseFormData(prev => ({ ...prev, [name]: formattedDate }));
            } else {
                setBaseFormData(prev => ({ ...prev, [name]: '' }));
            }
        } else {
            setBaseFormData(prev => ({ ...prev, [name]: value }));
        }

        // Clear error for this field when changed
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: null }));
        }
    };

    // Add a new payment entry with validation
    const addPaymentEntry = () => {
        // If we're currently editing an entry, finish editing first
        if (editingIndex >= 0) {
            const currentEntry = paymentEntries[editingIndex];

            // Validate the current entry before finishing edit
            if (!currentEntry.tipo_pagamento_id || !currentEntry.categoria_pagamento_id || currentEntry.valor <= 0) {
                toast.warning('Preencha o tipo, categoria e valor do pagamento atual antes de adicionar um novo');
                return;
            }

            // Exit edit mode
            setEditingIndex(-1);
        } else {
            // Add a new entry and start editing it
            setPaymentEntries(prev => [
                ...prev,
                {
                    tipo_pagamento_id: '',
                    tipo_pagamento_nome: '',
                    categoria_pagamento_id: '',
                    categoria_pagamento_nome: '',
                    valor: 0,
                    displayValue: '0,00'
                }
            ]);

            // Set the new entry as the one being edited
            setEditingIndex(paymentEntries.length);
        }
    };

    // Start editing an existing entry
    const startEditingEntry = (index) => {
        setEditingIndex(index);
    };

    // Finish editing an entry
    const finishEditingEntry = (index) => {
        const entry = paymentEntries[index];

        // Validate the entry before finishing edit
        if (!entry.tipo_pagamento_id || !entry.categoria_pagamento_id || entry.valor <= 0) {
            toast.warning('Preencha o tipo, categoria e valor do pagamento antes de finalizar a edição');
            return;
        }

        setEditingIndex(-1);
    };

    // Remove a payment entry
    const removePaymentEntry = (index) => {
        setPaymentEntries(prev => prev.filter((_, i) => i !== index));

        // If we were editing this entry, reset editing state
        if (editingIndex === index) {
            setEditingIndex(-1);
        } else if (editingIndex > index) {
            // Adjust editing index if we remove an entry before the one being edited
            setEditingIndex(editingIndex - 1);
        }
    };

    // Handle payment entry changes
    const handlePaymentEntryChange = (index, field, value) => {
        setPaymentEntries(prev => {
            const updated = [...prev];

            if (field === 'tipo_pagamento_id') {
                const selectedType = tiposPagamento.find(t => t.id === value);
                updated[index] = {
                    ...updated[index],
                    [field]: value,
                    tipo_pagamento_nome: selectedType ?
                        (selectedType.descricao || formatTipoPagamento(selectedType.tipo)) : '',
                    // Reset category when payment type changes
                    categoria_pagamento_id: '',
                    categoria_pagamento_nome: ''
                };
            } else if (field === 'categoria_pagamento_id') {
                const selectedCategory = categoriasPagamento.find(c => c.id === value);
                updated[index] = {
                    ...updated[index],
                    [field]: value,
                    categoria_pagamento_nome: selectedCategory?.nome || ''
                };
            } else if (field === 'valor') {
                // Handle currency formatting
                if (value === '') {
                    value = '0';
                }

                // Allow only numeric input, comma, and dot
                if (!/^[0-9.,]*$/.test(value)) return updated;

                // Remove existing formatting to get clean input
                const cleanValue = value.replace(/\./g, '').replace(',', '');

                // Format with thousands separators
                const formattedValue = formatCurrencyInput(cleanValue);

                // Convert to number for form data
                const numericValue = parseFloat(formattedValue.replace(/\./g, '').replace(',', '.')) || 0;

                updated[index] = {
                    ...updated[index],
                    valor: numericValue,
                    displayValue: formattedValue
                };
            } else {
                updated[index] = {
                    ...updated[index],
                    [field]: value
                };
            }

            return updated;
        });

        // Clear errors
        if (errors.paymentEntries) {
            setErrors(prev => ({ ...prev, paymentEntries: null }));
        }
    };

    // Format currency on blur
    const handleValueBlur = (index) => {
        setPaymentEntries(prev => {
            const updated = [...prev];
            const entry = updated[index];

            // Format with thousands separators and decimal comma
            const formatted = entry.valor.toLocaleString('pt-BR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });

            updated[index] = {
                ...entry,
                displayValue: formatted
            };

            return updated;
        });
    };

    // Get filtered categories for a payment type
    const getFilteredCategories = (tipoId) => {
        if (!categoriasPagamento || !tipoId) return [];

        // Filter categories that match this payment type
        return categoriasPagamento.filter(cat =>
            cat.tipo_pagamento_id === tipoId && cat.ativo
        );
    };

    const validateForm = () => {
        const newErrors = {};

        if (!baseFormData.loja_id) {
            newErrors.loja_id = 'Loja é obrigatória';
        }

        if (!baseFormData.data) {
            newErrors.data = 'Data é obrigatória';
        }

        // Check if there are any payment entries with values
        const entriesWithValues = paymentEntries.filter(entry => entry.valor > 0);

        if (entriesWithValues.length === 0) {
            newErrors.paymentEntries = 'Adicione pelo menos um pagamento com valor';
        } else {
            // Only validate entries that have a value
            const invalidEntries = entriesWithValues.some(entry =>
                !entry.tipo_pagamento_id ||
                !entry.categoria_pagamento_id
            );

            if (invalidEntries) {
                newErrors.paymentEntries = 'Pagamentos com valor devem ter tipo e categoria selecionados';
            }
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const hasDataChanged = useCallback(() => {
        if (!originalData) return true;

        // Check base data changes
        if (baseFormData.loja_id !== originalData.loja_id) return true;
        if (baseFormData.data !== formatDateForDisplay(new Date(originalData.data))) return true;
        if (baseFormData.descricao !== originalData.descricao) return true;

        // Check payment changes - simplified comparison
        if (paymentEntries.length !== originalData.pagamentos.length) return true;

        // Compare each payment entry
        for (const entry of paymentEntries) {
            if (entry.id) {
                // Existing entry - find and compare
                const original = originalData.pagamentos.find(p => p.id === entry.id);
                if (!original) return true;
                if (entry.tipo_pagamento_id !== original.tipo_pagamento_id) return true;
                if (entry.categoria_pagamento_id !== original.categoria_pagamento_id) return true;
                if (Math.abs(entry.valor - original.valor) > 0.001) return true;
            } else {
                // New entry
                return true;
            }
        }

        return false;
    }, [baseFormData, originalData, paymentEntries]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        // Check if data has changed
        if (registroCaixa && !hasDataChanged()) {
            toast.info('Nenhuma alteração detectada');
            onClose();
            return;
        }

        setIsLoading(true);

        try {
            // Prepare data for submission
            const dataToSubmit = {
                ...baseFormData,
                data: formatDateForBackend(baseFormData.data),
                pagamentos: paymentEntries
                    .filter(entry => entry.valor > 0) // Only include entries with values
                    .map(entry => ({
                        id: entry.id, // Include ID if editing
                        tipo_pagamento_id: entry.tipo_pagamento_id,
                        categoria_pagamento_id: entry.categoria_pagamento_id,
                        valor: entry.valor
                    }))
            };

            if (registroCaixa) {
                // Update existing registro
                await instance.put('registro-caixa/update-batch', dataToSubmit);
                toast.success('Registro de caixa atualizado com sucesso!');
            } else {
                // Create new registro
                await instance.post('registro-caixa/create-batch', dataToSubmit);
                toast.success('Registro de caixa criado com sucesso!');
            }

            if (onSave) onSave();
            onClose();
        } catch (error) {
            console.error('Failed to save registro caixa:', error);
            toast.error(error.response?.data?.message || 'Falha ao salvar registro de caixa', errorToastObject);
        } finally {
            setIsLoading(false);
        }
    };

    const handleClose = () => {
        if (hasDataChanged()) {
            setIsConfirmModalOpen(true);
        } else {
            onClose();
        }
    };

    const handleConfirmClose = () => {
        setIsConfirmModalOpen(false);
        onClose();
    };

    const handleCancelClose = () => {
        setIsConfirmModalOpen(false);
    };

    if (!isOpen) return null;

    return (
        <dialog open={isOpen} className="modal modal-bottom sm:modal-middle">
            <div className="modal-box max-w-3xl p-3">
                {/* Header */}
                <div className="flex justify-between items-center mb-2">
                    <h3 className="text-base font-medium">
                        {registroCaixa ? 'Editar Registro de Caixa' : 'Novo Registro de Caixa'}
                    </h3>
                    <button
                        onClick={handleClose}
                        className="btn btn-xs btn-circle btn-ghost"
                    >
                        <FaTimes />
                    </button>
                </div>

                {isLoading ? (
                    <Loading />
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-2">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {/* Data */}
                            <div className="form-control">
                                <label className="label py-0">
                                    <span className="label-text text-xs">Data*</span>
                                </label>
                                <input
                                    type="date"
                                    name="data"
                                    value={formatDateForDateInput(baseFormData.data)}
                                    onChange={handleBaseChange}
                                    className={`input input-bordered input-sm w-full text-base-content ${errors.data ? 'input-error' : ''}`}
                                />
                                {errors.data && <span className="text-error text-xs mt-0.5">{errors.data}</span>}
                            </div>

                            {/* Loja */}
                            <div className="form-control">
                                <label className="label py-0">
                                    <span className="label-text text-xs">Loja*</span>
                                </label>
                                <select
                                    name="loja_id"
                                    value={baseFormData.loja_id}
                                    onChange={handleBaseChange}
                                    className={`select select-bordered select-sm w-full text-base-content ${errors.loja_id ? 'select-error' : ''}`}
                                    style={{ color: 'white' }}
                                >
                                    <option value="" style={{ color: 'white' }}>Selecione uma loja</option>
                                    {Array.isArray(lojas) && lojas.map(loja => (
                                        <option key={loja.id} value={loja.id} style={{ color: 'white' }}>{loja.nome}</option>
                                    ))}
                                </select>
                                {errors.loja_id && <span className="text-error text-xs mt-0.5">{errors.loja_id}</span>}
                            </div>

                            {/* Descrição - Full width */}
                            <div className="form-control md:col-span-2">
                                <label className="label py-0">
                                    <span className="label-text text-xs">Descrição (opcional)</span>
                                </label>
                                <textarea
                                    name="descricao"
                                    value={baseFormData.descricao}
                                    onChange={handleBaseChange}
                                    className="textarea textarea-bordered textarea-sm w-full h-16 text-base-content"
                                    placeholder="Observações sobre o registro de caixa"
                                ></textarea>
                            </div>
                        </div>

                        {/* Payment Types Section - More Compact */}
                        <div className="mt-2">
                            <div className="flex justify-between items-center mb-1">
                                <h4 className="text-sm font-medium">Valores por Tipo de Pagamento</h4>
                                {/* Only show check icon when editing an entry */}
                                {editingIndex >= 0 && (
                                    <button
                                        type="button"
                                        className="btn btn-xs btn-success"
                                        onClick={() => finishEditingEntry(editingIndex)}
                                        title="Concluir edição"
                                    >
                                        <FaCheck size={12} />
                                    </button>
                                )}
                            </div>

                            {errors.paymentEntries && (
                                <div className="alert alert-error py-1 mb-1">
                                    <span className="text-xs">{errors.paymentEntries}</span>
                                </div>
                            )}

                            {paymentEntries.length === 0 ? (
                                <div className="text-center py-2 bg-base-200 rounded-lg mb-2">
                                    <p className="text-xs text-gray-500">Nenhum pagamento adicionado</p>
                                </div>
                            ) : (
                                <div className="space-y-2 mb-2">
                                    {paymentEntries.map((pagamento, index) => (
                                        <div key={index} className="card bg-base-100 shadow-sm">
                                            <div className="card-body p-2">
                                                {editingIndex === index ? (
                                                    // Edit mode - show form inputs
                                                    <>
                                                        <div className="flex justify-between items-center mb-1">
                                                            <span className="text-xs font-medium">Editando pagamento</span>
                                                            <div className="flex gap-1">
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-xs btn-success"
                                                                    onClick={() => finishEditingEntry(index)}
                                                                    title="Concluir edição"
                                                                >
                                                                    <FaCheck size={10} />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-xs btn-ghost text-error"
                                                                    onClick={() => removePaymentEntry(index)}
                                                                    title="Remover pagamento"
                                                                >
                                                                    <FaTrash size={10} />
                                                                </button>
                                                            </div>
                                                        </div>

                                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-1">
                                                            {/* Payment Type Selection */}
                                                            <div className="form-control">
                                                                <select
                                                                    value={pagamento.tipo_pagamento_id}
                                                                    onChange={(e) => handlePaymentEntryChange(index, 'tipo_pagamento_id', e.target.value)}
                                                                    className={`select select-bordered select-xs w-full ${!pagamento.tipo_pagamento_id ? 'select-error' : ''}`}
                                                                    style={{ color: 'white' }}
                                                                >
                                                                    <option value="" style={{ color: 'white' }}>Tipo de Pagamento* ({tiposPagamento?.length || 0})</option>
                                                                    {Array.isArray(tiposPagamento) && tiposPagamento.length > 0 ? (
                                                                        tiposPagamento.map(tipo => (
                                                                            <option key={tipo.id} value={tipo.id} style={{ color: 'white' }}>
                                                                                {tipo.descricao || formatTipoPagamento(tipo.tipo) || `Tipo ${tipo.id}`}
                                                                            </option>
                                                                        ))
                                                                    ) : (
                                                                        <option value="" disabled style={{ color: 'white' }}>Nenhum tipo disponível</option>
                                                                    )}
                                                                </select>
                                                            </div>

                                                            {/* Payment Category Selection */}
                                                            <div className="form-control">
                                                                <select
                                                                    value={pagamento.categoria_pagamento_id}
                                                                    onChange={(e) => handlePaymentEntryChange(index, 'categoria_pagamento_id', e.target.value)}
                                                                    className={`select select-bordered select-xs w-full ${pagamento.tipo_pagamento_id && !pagamento.categoria_pagamento_id ? 'select-error' : ''}`}
                                                                    disabled={!pagamento.tipo_pagamento_id}
                                                                    style={{ color: 'white' }}
                                                                >
                                                                    <option value="" style={{ color: 'white' }}>Categoria*</option>
                                                                    {getFilteredCategories(pagamento.tipo_pagamento_id).map(cat => (
                                                                        <option key={cat.id} value={cat.id} style={{ color: 'white' }}>
                                                                            {cat.nome}
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                            </div>

                                                            {/* Payment Value */}
                                                            <div className="form-control">
                                                                <div className="relative">
                                                                    <span className="absolute left-2 top-1/2 transform -translate-y-1/2 text-xs">R$</span>
                                                                    <input
                                                                        type="text"
                                                                        inputMode="decimal"
                                                                        value={pagamento.displayValue}
                                                                        onChange={(e) => handlePaymentEntryChange(index, 'valor', e.target.value)}
                                                                        onBlur={() => handleValueBlur(index)}
                                                                        className={`input input-bordered input-xs w-full pl-6 text-base-content ${pagamento.valor <= 0 ? 'input-error' : ''}`}
                                                                        placeholder="0,00*"
                                                                    />
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </>
                                                ) : (
                                                    // View mode - show labels only
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center gap-2">
                                                            {getPaymentIcon(pagamento.tipo_pagamento_nome)}
                                                            <div>
                                                                <div className="text-xs font-medium">
                                                                    {pagamento.tipo_pagamento_nome || 'Tipo não selecionado'}
                                                                </div>
                                                                <div className="text-xs text-gray-500">
                                                                    {pagamento.categoria_pagamento_nome || 'Categoria não selecionada'}
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-sm font-bold">
                                                                {formatCurrency(pagamento.valor)}
                                                            </span>
                                                            <div className="flex gap-1">
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-xs btn-ghost text-primary"
                                                                    onClick={() => startEditingEntry(index)}
                                                                    title="Editar pagamento"
                                                                >
                                                                    <FaEdit size={10} />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-xs btn-ghost text-error"
                                                                    onClick={() => removePaymentEntry(index)}
                                                                    title="Remover pagamento"
                                                                >
                                                                    <FaTrash size={10} />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* New Payment Entry Form - Only show when no entry is being edited */}
                            {editingIndex === -1 && (
                                <div className="card bg-base-200 shadow-sm p-2 mb-2">
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-xs font-medium">Novo registro</span>
                                        <button
                                            type="button"
                                            className="btn btn-xs btn-primary"
                                            onClick={addPaymentEntry}
                                            title="Adicionar pagamento"
                                        >
                                            <FaPlus size={10} />
                                        </button>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-1">
                                        {/* Payment Type Selection */}
                                        <div className="form-control">
                                            <select
                                                className="select select-bordered select-xs w-full"
                                                style={{ color: 'white' }}
                                                onChange={(e) => {
                                                    const selectedType = tiposPagamento.find(t => t.id === e.target.value);
                                                    setPaymentEntries(prev => [
                                                        ...prev,
                                                        {
                                                            tipo_pagamento_id: e.target.value,
                                                            tipo_pagamento_nome: selectedType ?
                                                                (selectedType.descricao || formatTipoPagamento(selectedType.tipo)) : '',
                                                            categoria_pagamento_id: '',
                                                            categoria_pagamento_nome: '',
                                                            valor: 0,
                                                            displayValue: '0,00'
                                                        }
                                                    ]);
                                                    setEditingIndex(paymentEntries.length);
                                                }}
                                            >
                                                <option value="" style={{ color: 'white' }}>Tipo de Pagamento*</option>
                                                {Array.isArray(tiposPagamento) && tiposPagamento.length > 0 ? (
                                                    tiposPagamento.map(tipo => (
                                                        <option key={tipo.id} value={tipo.id} style={{ color: 'white' }}>
                                                            {tipo.descricao || formatTipoPagamento(tipo.tipo) || `Tipo ${tipo.id}`}
                                                        </option>
                                                    ))
                                                ) : (
                                                    <option value="" disabled style={{ color: 'white' }}>Nenhum tipo disponível</option>
                                                )}
                                            </select>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Total Summary Card - More Compact */}
                            <div className="card bg-base-200 shadow-sm p-2 mb-2">
                                <div className="flex justify-between items-center">
                                    <div className="flex items-center gap-1">
                                        <FaCalculator size={12} className="text-primary" />
                                        <span className="text-xs font-medium">Total do Caixa</span>
                                    </div>
                                    <div className="text-sm font-bold text-primary">
                                        {formatCurrency(totalCaixa)}
                                    </div>
                                </div>
                                {paymentEntries.length > 0 && paymentEntries.some(p => p.valor > 0) && (
                                    <>
                                        <div className="divider my-1"></div>
                                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 text-xs">
                                            {paymentEntries.filter(p => p.valor > 0).map((entry, index) => (
                                                <div key={index} className="flex justify-between">
                                                    <span>{entry.tipo_pagamento_nome || `Pagamento ${index + 1}`}:</span>
                                                    <span className="font-medium">{formatCurrency(entry.valor)}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>

                        <div className="modal-action mt-2 flex-wrap gap-1">
                            <button
                                type="button"
                                className="btn btn-outline btn-xs"
                                onClick={handleClose}
                                disabled={isLoading}
                            >
                                <span className="text-xs">Cancelar</span>
                            </button>

                            <button
                                type="submit"
                                className="btn btn-primary btn-xs"
                                disabled={isLoading || editingIndex >= 0}
                            >
                                <FaSave size={10} className="mr-1" />
                                <span className="text-xs">
                                    {isLoading ? 'Salvando...' : 'Salvar'}
                                </span>
                            </button>
                        </div>
                    </form>
                )}
            </div>

            <ConfirmationModal
                isOpen={isConfirmModalOpen}
                onClose={handleCancelClose}
                onConfirm={handleConfirmClose}
                title="Descartar alterações"
                message="Você tem alterações não salvas. Deseja realmente sair sem salvar?"
                confirmText="Sim, descartar"
                cancelText="Não, continuar editando"
            />
        </dialog>
    );
}


