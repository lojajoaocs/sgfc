import React, { useCallback } from 'react';
import { FaChevronDown, FaChevronRight, FaEdit, FaTrash } from 'react-icons/fa';
import { formatCurrency } from '../../utils/formattDateCurrency';
import Loading from '../Loading';

export default function ExpandableGroupTable({
  // Group data props
  groups = [],
  groupTotals = [],
  
  // Expansion state props
  expandedGroups = {},
  onToggleGroup,
  expandAll = false,
  onToggleExpandAll,
  
  // Action handlers
  onBatchEdit,
  onBatchDelete,
  onEditItem,
  onDeleteItem,
  onViewItem,
  
  // Customization props
  renderGroupHeader,
  renderGroupSummary,
  renderExpandedContent,
  
  // Permission props
  canEdit = true,
  canDelete = true,
  
  // Optional props
  emptyMessage = 'No data available',
  isLoading = false,
  
  // Additional action props
  additionalActions = null,
  
  // Group type for conditional rendering
  groupType = 'default' // 'caixa', 'despesa', 'meta', 'venda_corporativa', 'ponto_extra'
}) {
  // Default group header renderer if not provided
  const defaultGroupHeader = useCallback((group) => (
    <div className="flex items-center gap-2">
      {expandedGroups[group.id] ? <FaChevronDown /> : <FaChevronRight />}
      <h3 className="font-bold">{group.name || group.nome || group.title}</h3>
      <div className="badge badge-sm">{group.subtitle || group.lojaNome}</div>
    </div>
  ), [expandedGroups]);

  // Default group summary renderer if not provided
  const defaultGroupSummary = useCallback((group, total) => {
    // Determine what property to use for item count based on group type
    let itemsCount = 0;
    
    if (group.registros) {
      itemsCount = group.registros.length;
    } else if (group.items) {
      itemsCount = group.items.length;
    } else if (group.vendas) {
      itemsCount = group.vendas.length;
    } else if (group.pontos) {
      itemsCount = group.pontos.length;
    }
    
    return (
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="text-sm">Total:</span>
          <span className="font-bold">{formatCurrency(total)}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm">Items:</span>
          <span className="font-bold">{itemsCount}</span>
        </div>
      </div>
    );
  }, []);

  // Render different content based on group type
  const getGroupTypeIndicator = useCallback(() => {
    switch(groupType) {
      case 'caixa':
        return <div className="badge badge-sm badge-primary">Caixa</div>;
      case 'despesa':
        return <div className="badge badge-sm badge-secondary">Despesa</div>;
      case 'meta':
        return <div className="badge badge-sm badge-accent">Meta</div>;
      case 'venda_corporativa':
        return <div className="badge badge-sm badge-success">Venda Corporativa</div>;
      case 'ponto_extra':
        return <div className="badge badge-sm badge-warning">Ponto Extra</div>;
      default:
        return null;
    }
  }, [groupType]);

  // If loading, show loading component
  if (isLoading) {
    return <Loading />;
  }

  return (
    <div className="space-y-2">
      {/* Toggle expand all button */}
      {groups.length > 0 && (
        <div className="flex justify-end mb-2">
          <button 
            className="btn btn-sm btn-outline"
            onClick={onToggleExpandAll}
          >
            {expandAll ? 'Recolher Todos' : 'Expandir Todos'}
          </button>
        </div>
      )}
      
      {groups.length > 0 ? (
        groupTotals.map((group) => (
          <div key={group.id} className="card bg-base-100 shadow-sm">
            {/* Group Header */}
            <div
              className="p-3 flex items-center justify-between cursor-pointer hover:bg-base-300"
              onClick={() => onToggleGroup(group.id)}
            >
              {/* Left side - Group info */}
              <div className="flex items-center gap-2">
                {renderGroupHeader ? renderGroupHeader(group) : defaultGroupHeader(group)}
                {getGroupTypeIndicator()}
              </div>
              
              {/* Right side - Summary and actions */}
              <div className="flex items-center gap-2">
                {renderGroupSummary ? renderGroupSummary(group) : defaultGroupSummary(group, group.total)}
                
                {/* Action buttons */}
                {(canEdit || canDelete) && (
                  <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                    {canEdit && (
                      <button
                        className="btn btn-sm btn-ghost text-info"
                        onClick={(e) => {
                          e.stopPropagation();
                          onBatchEdit(group);
                        }}
                      >
                        <FaEdit className="text-lg" />
                      </button>
                    )}
                    {canDelete && (
                      <button
                        className="btn btn-sm btn-ghost text-error"
                        onClick={(e) => {
                          e.stopPropagation();
                          onBatchDelete(group);
                        }}
                      >
                        <FaTrash className="text-lg" />
                      </button>
                    )}
                    {additionalActions && additionalActions(group)}
                  </div>
                )}
              </div>
            </div>

            {/* Expanded Content */}
            {expandedGroups[group.id] && (
              <div className="px-3 pb-3">
                {renderExpandedContent ? (
                  renderExpandedContent(group, { onEditItem, onDeleteItem, onViewItem, canEdit, canDelete })
                ) : (
                  <div className="text-center py-2">No detailed view available</div>
                )}
              </div>
            )}
          </div>
        ))
      ) : (
        <div className="text-center py-6">
          <p className="text-gray-500">{emptyMessage}</p>
        </div>
      )}
    </div>
  );
}
