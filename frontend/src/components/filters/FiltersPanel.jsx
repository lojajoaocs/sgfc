import React from 'react';
import { FaTimes } from 'react-icons/fa';

/**
 * Filters panel component for filtering data
 * @param {Object} props Component props
 * @returns {JSX.Element} FiltersPanel component
 */
export default function FiltersPanel({
    dateFilter,
    startDate,
    endDate,
    selectedLoja,
    selectedTipo,
    selectedCategoria,
    lojas = [],
    tiposPagamento = [],
    tiposDespesa = [],
    categoriasPagamento = [],
    categoriasDespesa = [],
    searchValue = '',
    onStartDateChange,
    onEndDateChange,
    onLojaChange,
    onTipoChange,
    onCategoriaChange,
    onSearchChange,
    onResetFilters,
    pageName = 'despesa' // Default to despesa
}) {

    // Determine which types to use based on pageName
    const tipos = pageName === 'caixa' ? tiposPagamento : tiposDespesa;

    // Determine if we should show the categoria field
    const showCategoria = pageName === 'despesa' || (pageName === 'caixa' && categoriasPagamento?.length > 0);

    // Get the appropriate categorias based on page type
    const categorias = pageName === 'caixa' ? categoriasPagamento : categoriasDespesa;

    // Determine the relationship field name based on pageName
    const tipoRelationField = pageName === 'caixa' ? 'tipo_pagamento_id' : 'tipo_despesa_id';

    // Labels based on page type
    const tipoLabel = pageName === 'caixa' ? 'Tipo de Pagamento' : 'Tipo';
    const categoriaLabel = pageName === 'caixa' ? 'Categoria de Pagamento' : 'Categoria';

    return (
        <div className="bg-base-200 p-2 rounded-lg mb-3">
            <div className="flex justify-between items-center mb-1">
                <h3 className="text-sm font-medium">Filtros</h3>
                <button
                    className="btn btn-xs btn-ghost"
                    onClick={onResetFilters}
                >
                    <FaTimes className="mr-1" /> Limpar
                </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {dateFilter === 'custom' && (
                    <>
                        <div className="form-control">
                            <label className="label py-0">
                                <span className="label-text text-xs">Data Inicial</span>
                            </label>
                            <input
                                type="date"
                                className="input input-bordered input-xs md:input-sm w-full"
                                value={startDate}
                                onChange={(e) => onStartDateChange(e.target.value)}
                            />
                        </div>

                        <div className="form-control">
                            <label className="label py-0">
                                <span className="label-text text-xs">Data Final</span>
                            </label>
                            <input
                                type="date"
                                className="input input-bordered input-xs md:input-sm w-full"
                                value={endDate}
                                onChange={(e) => onEndDateChange(e.target.value)}
                            />
                        </div>
                    </>
                )}

                <div className="form-control">
                    <label className="label py-0">
                        <span className="label-text text-xs">Loja</span>
                    </label>
                    <select
                        className="select select-bordered select-xs md:select-sm w-full"
                        value={selectedLoja}
                        onChange={(e) => onLojaChange(e.target.value)}
                    >
                        <option value="">Todas</option>
                        {lojas.map(loja => (
                            <option key={loja.id} value={loja.id}>{loja.nome}</option>
                        ))}
                    </select>
                </div>

                <div className="form-control">
                    <label className="label py-0">
                        <span className="label-text text-xs">{tipoLabel}</span>
                    </label>
                    <select
                        className="select select-bordered select-xs md:select-sm w-full"
                        value={selectedTipo}
                        onChange={(e) => onTipoChange(e.target.value)}
                    >
                        <option value="">Todos</option>
                        {tipos.map(tipo => (
                            <option key={tipo.id} value={tipo.id}>
                                {tipo.descricao || tipo.nome || '(Sem descrição)'}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Only show categoria if needed */}
                {showCategoria && onCategoriaChange && (
                    <div className="form-control">
                        <label className="label py-0">
                            <span className="label-text text-xs">{categoriaLabel}</span>
                        </label>
                        <select
                            className="select select-bordered select-xs md:select-sm w-full"
                            value={selectedCategoria || ''}
                            onChange={(e) => onCategoriaChange(e.target.value)}
                            disabled={!selectedTipo}
                        >
                            <option value="">Todas</option>
                            {categorias
                                .filter(cat => !selectedTipo || cat[tipoRelationField] === selectedTipo)
                                .map(categoria => (
                                    <option key={categoria.id} value={categoria.id}>
                                        {categoria.descricao || categoria.nome || '(Sem descrição)'}
                                    </option>
                                ))
                            }
                        </select>
                    </div>
                )}
                <div className="form-control">
                    <label className="label py-0">
                        <span className="label-text text-xs">Busca</span>
                    </label>
                    <input
                        type="text"
                        placeholder="Buscar..."
                        className="input input-bordered input-xs md:input-sm w-full"
                        value={searchValue}
                        onChange={(e) => onSearchChange(e.target.value)}
                    />
                </div>
            </div>
        </div>
    );
};

