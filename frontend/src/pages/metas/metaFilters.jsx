import React from 'react';

const MetaFilters = ({ 
  searchField, 
  onSearchFieldChange, 
  searchQuery, 
  onSearchQueryChange, 
  showActive, 
  onShowActiveChange, 
  selectedLoja, 
  onSelectedLojaChange, 
  lojas 
}) => {
  return (
    <div className="flex flex-col md:flex-row gap-2 w-full md:w-auto my-4">
      <select
        value={searchField}
        onChange={(e) => onSearchFieldChange(e.target.value)}
        className="select select-bordered w-full md:w-32"
      >
        <option value="nome">Nome</option>
        <option value="descricao">Descrição</option>
        <option value="valor">Valor</option>
        <option value="loja">Loja</option>
      </select>

      <input
        type="text"
        value={searchQuery}
        onChange={(e) => onSearchQueryChange(e.target.value)}
        placeholder="Buscar..."
        className="input input-bordered w-full md:w-64"
      />

      <select
        value={selectedLoja}
        onChange={(e) => onSelectedLojaChange(e.target.value)}
        className="select select-bordered w-full md:w-48"
      >
        <option value="">Todas as Lojas</option>
        {lojas.map(loja => (
          <option key={loja.id} value={loja.id}>{loja.nome}</option>
        ))}
      </select>

      <label className="label cursor-pointer justify-start gap-2">
        <span className="label-text">Mostrar apenas ativos</span>
        <input
          type="checkbox"
          checked={showActive}
          onChange={(e) => onShowActiveChange(e.target.checked)}
          className="checkbox checkbox-primary"
        />
      </label>
    </div>
  );
};

export default MetaFilters;
