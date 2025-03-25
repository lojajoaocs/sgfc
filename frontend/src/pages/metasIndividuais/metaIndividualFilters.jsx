import React from 'react';

export default function MetaIndividualFilters({
    searchField,
    onSearchFieldChange,
    searchQuery,
    onSearchQueryChange,
    selectedMeta,
    onSelectedMetaChange,
    selectedColaborador,
    onSelectedColaboradorChange,
    metas,
    colaboradores
}) {
    return (
        <div className="flex flex-col md:flex-row gap-2 w-full md:w-auto my-4">
            <select
                value={searchField}
                onChange={(e) => onSearchFieldChange(e.target.value)}
                className="select select-bordered w-full md:w-32"
            >
                <option value="colaborador">Colaborador</option>
                <option value="meta">Meta</option>
                <option value="valor_meta">Valor Meta</option>
                <option value="valor_realizado">Valor Realizado</option>
            </select>

            <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchQueryChange(e.target.value)}
                placeholder="Buscar..."
                className="input input-bordered w-full md:w-64"
            />

            <select
                value={selectedMeta}
                onChange={(e) => onSelectedMetaChange(e.target.value)}
                className="select select-bordered w-full md:w-48"
            >
                <option value="">Todas as metas</option>
                {Array.isArray(metas) && metas.map(meta => (
                    <option key={meta.id} value={meta.id}>{meta.nome}</option>
                ))}
            </select>

            <select
                value={selectedColaborador}
                onChange={(e) => onSelectedColaboradorChange(e.target.value)}
                className="select select-bordered w-full md:w-48"
            >
                <option value="">Todos os colaboradores</option>
                {Array.isArray(colaboradores) && colaboradores.map(colaborador => (
                    <option key={colaborador.id} value={colaborador.id}>
                        {colaborador.username || colaborador.email}
                    </option>
                ))}
            </select>
        </div>
    );
}
