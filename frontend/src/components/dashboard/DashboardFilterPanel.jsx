import React, { useState } from 'react';
import { FaCalendarAlt, FaFilter, FaStore, FaCheck, FaTimes } from 'react-icons/fa';

export default function DashboardFilterPanel ({ filters, onApplyFilters, onCancel, stores = [] }) {
    const [localFilters, setLocalFilters] = useState({
        time_range: filters.time_range || 'month',
        comparison_type: filters.comparison_type || 'year',
        loja_id: filters.loja_id || null,
        year: filters.year || new Date().getFullYear(),
        month: filters.month || new Date().getMonth() + 1,
        start_date: filters.start_date || null,
        end_date: filters.end_date || null,
        include_ponto_extra: filters.include_ponto_extra !== false,
        include_venda_corporativa: filters.include_venda_corporativa !== false
    });

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setLocalFilters(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleStoreChange = (e) => {
        const value = e.target.value;
        setLocalFilters(prev => ({
            ...prev,
            loja_id: value === 'all' ? null : value
        }));
    };

    const handleApply = () => {
        // Convert string values to appropriate types
        const processedFilters = {
            ...localFilters,
            year: parseInt(localFilters.year),
            month: parseInt(localFilters.month),
            loja_id: localFilters.loja_id ? localFilters.loja_id : null
        };

        onApplyFilters(processedFilters);
    };

    return (
        <div className="card bg-base-100 shadow-lg mb-6">
            <div className="card-body">
                <h2 className="card-title flex items-center">
                    <FaFilter className="mr-2" /> Filtros do Dashboard
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                    {/* Time Range Filter */}
                    <div className="form-control">
                        <label className="label">
                            <span className="label-text">Período</span>
                        </label>
                        <select
                            className="select select-bordered w-full"
                            name="time_range"
                            value={localFilters.time_range}
                            onChange={handleChange}
                        >
                            <option value="month">Mês</option>
                            <option value="quarter">Trimestre</option>
                            <option value="year">Ano</option>
                            <option value="custom">Personalizado</option>
                        </select>
                    </div>

                    {/* Year Filter */}
                    <div className="form-control">
                        <label className="label">
                            <span className="label-text">Ano</span>
                        </label>
                        <select
                            className="select select-bordered w-full"
                            name="year"
                            value={localFilters.year}
                            onChange={handleChange}
                        >
                            {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map(year => (
                                <option key={year} value={year}>{year}</option>
                            ))}
                        </select>
                    </div>

                    {/* Month Filter (only shown when time_range is month) */}
                    {localFilters.time_range === 'month' && (
                        <div className="form-control">
                            <label className="label">
                                <span className="label-text">Mês</span>
                            </label>
                            <select
                                className="select select-bordered w-full"
                                name="month"
                                value={localFilters.month}
                                onChange={handleChange}
                            >
                                {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                                    <option key={month} value={month}>
                                        {new Date(2000, month - 1, 1).toLocaleString('pt-BR', { month: 'long' })}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    {/* Custom Date Range (only shown when time_range is custom) */}
                    {localFilters.time_range === 'custom' && (
                        <>
                            <div className="form-control">
                                <label className="label">
                                    <span className="label-text">Data Inicial</span>
                                </label>
                                <div className="relative">
                                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                                        <FaCalendarAlt className="text-gray-400" />
                                    </span>
                                    <input
                                        type="date"
                                        className="input input-bordered w-full pl-10"
                                        name="start_date"
                                        value={localFilters.start_date || ''}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            <div className="form-control">
                                <label className="label">
                                    <span className="label-text">Data Final</span>
                                </label>
                                <div className="relative">
                                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                                        <FaCalendarAlt className="text-gray-400" />
                                    </span>
                                    <input
                                        type="date"
                                        className="input input-bordered w-full pl-10"
                                        name="end_date"
                                        value={localFilters.end_date || ''}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>
                        </>
                    )}

                    {/* Comparison Type */}
                    <div className="form-control">
                        <label className="label">
                            <span className="label-text">Tipo de Comparação</span>
                        </label>
                        <select
                            className="select select-bordered w-full"
                            name="comparison_type"
                            value={localFilters.comparison_type}
                            onChange={handleChange}
                        >
                            <option value="year">Ano anterior</option>
                            <option value="previous_period">Período anterior</option>
                        </select>
                    </div>

                    {/* Store Filter */}
                    <div className="form-control">
                        <label className="label">
                            <span className="label-text">Loja</span>
                        </label>
                        <div className="relative">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                                <FaStore className="text-gray-400" />
                            </span>
                            <select
                                className="select select-bordered w-full pl-10"
                                name="loja_id"
                                value={localFilters.loja_id || 'all'}
                                onChange={handleStoreChange}
                            >
                                <option value="all">Todas as lojas</option>
                                {stores.map(store => (
                                    <option key={store.id} value={store.id}>{store.nome}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Include Ponto Extra */}
                    <div className="form-control">
                        <label className="label cursor-pointer justify-start gap-2">
                            <input
                                type="checkbox"
                                className="checkbox checkbox-primary"
                                name="include_ponto_extra"
                                checked={localFilters.include_ponto_extra}
                                onChange={handleChange}
                            />
                            <span className="label-text">Incluir Ponto Extra</span>
                        </label>
                    </div>

                    {/* Include Venda Corporativa */}
                    <div className="form-control">
                        <label className="label cursor-pointer justify-start gap-2">
                            <input
                                type="checkbox"
                                className="checkbox checkbox-primary"
                                name="include_venda_corporativa"
                                checked={localFilters.include_venda_corporativa}
                                onChange={handleChange}
                            />
                            <span className="label-text">Incluir Venda Corporativa</span>
                        </label>
                    </div>
                </div>

                <div className="card-actions justify-end mt-6">
                    <button
                        className="btn btn-outline btn-sm gap-2"
                        onClick={onCancel}
                    >
                        <FaTimes /> Cancelar
                    </button>
                    <button
                        className="btn btn-primary btn-sm gap-2"
                        onClick={handleApply}
                    >
                        <FaCheck /> Aplicar Filtros
                    </button>
                </div>
            </div>
        </div>
    );
};
