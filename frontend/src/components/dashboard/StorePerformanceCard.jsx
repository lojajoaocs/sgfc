import React from 'react';
import { FaStore, FaChevronDown, FaChevronRight, FaMoneyBillWave, FaChartLine, FaExternalLinkAlt, FaBullseye, FaExclamationTriangle } from 'react-icons/fa';
import { GiExpense } from 'react-icons/gi';
import { formatCurrency } from '../../utils/formattDateCurrency';
import Loading from '../Loading';

export default function StorePerformanceCard({ store, isSelected, onSelect, isLoading, detailedData }) {
  
  // Handle null or undefined store
  if (!store) {
    return null;
  }
  // Ensure we have numeric values
  const revenue = typeof store.revenue === 'object' ? store.revenue.raw :
    (typeof store.revenue === 'number' ? store.revenue : 0);

  const expenses = typeof store.expenses === 'object' ? store.expenses.raw :
    (typeof store.expenses === 'number' ? store.expenses : 0);

  return (
    <div className="card bg-base-100 shadow-lg">
      <div className="card-body p-5">
        <div
          className="flex justify-between items-center cursor-pointer"
          onClick={onSelect}
        >
          <div className="flex items-center">
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center mr-3">
              <FaStore className="text-white" />
            </div>
            <div>
              <h3 className="font-bold">{store.name}</h3>
              <p className="text-sm text-gray-500 flex items-center gap-2">
                {store.metaCount > 0 ? (
                  <>
                    <FaBullseye className="text-primary w-3 h-3" />
                    <span>
                      <span className="font-medium text-green-600">{store.completedMetaCount}</span>
                      <span className="text-gray-400">/</span>
                      <span className="font-medium">{store.metaCount}</span>
                      <span className="ml-1">metas atingidas</span>
                    </span>
                  </>
                ) : (
                  <>
                    <FaExclamationTriangle className="text-yellow-500 w-3 h-3" />
                    <span>Sem metas ativas</span>
                  </>
                )}
              </p>
            </div>
          </div>
          <div>
            {isSelected ? <FaChevronDown /> : <FaChevronRight />}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 mt-3">
          <div className="bg-base-200 p-2 rounded text-center">
            <p className="text-xs text-gray-500">Receita</p>
            <p className="font-bold text-green-600">{formatCurrency(revenue)}</p>
          </div>
          <div className="bg-base-200 p-2 rounded text-center">
            <p className="text-xs text-gray-500">Despesas</p>
            <p className="font-bold text-red-600">{formatCurrency(expenses)}</p>
          </div>
        </div>
        
        {/* Total (Receita + Despesas) */}
        <div className="text-center mt-2">
          <p className="text-xs text-gray-500">Total (Receita + Despesas)</p>
          <p className="font-bold text-primary">{formatCurrency(revenue + expenses)}</p>
        </div>

        {isSelected && (
          <div className="mt-4 border-t pt-4">
            {isLoading ? (
              <div className="flex justify-center py-4">
                <Loading size="sm" />
              </div>
            ) : detailedData ? (
              <div className="space-y-3">
                <h4 className="font-medium">Detalhes de Desempenho</h4>

                
                {/* Ponto Extra section */}
                {detailedData.performance?.pontoExtra && (
                  <div className="mt-2">
                    <h4 className="font-medium mb-2">Ponto Extra</h4>
                    <div className="bg-base-200 p-3 rounded-lg">
                      <div className="grid grid-cols-2 gap-2">
                        <div className="text-center">
                          <p className="text-xs text-gray-500">Receita</p>
                          <p className="font-bold text-green-600">
                            {formatCurrency(detailedData.performance.pontoExtra.revenue?.total || 0)}
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-gray-500">Despesas</p>
                          <p className="font-bold text-red-600">
                            {formatCurrency(detailedData.performance.pontoExtra.expenses?.total || 0)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Venda Corporativa section */}
                {detailedData.performance?.vendaCorporativa && (
                  <div className="mt-2">
                    <h4 className="font-medium mb-2">Venda Corporativa</h4>
                    <div className="bg-base-200 p-3 rounded-lg">
                      <div className="grid grid-cols-2 gap-2">
                        <div className="text-center">
                          <p className="text-xs text-gray-500">Receita</p>
                          <p className="font-bold text-green-600">
                            {formatCurrency(detailedData.performance.vendaCorporativa.revenue?.total || 0)}
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-gray-500">Despesas</p>
                          <p className="font-bold text-red-600">
                            {formatCurrency(detailedData.performance.vendaCorporativa.expenses?.total || 0)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Total performance (only section shown) */}
                <div className="bg-base-200 p-3 rounded-lg">
                  <h5 className="font-medium text-sm mb-2">Total Consolidado</h5>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="text-center">
                      <p className="text-xs text-gray-500">Receita</p>
                      <p className="font-bold text-green-600">
                        {formatCurrency(detailedData.performance?.totals?.revenue?.raw || 0)}
                      </p>
                      <p className="text-xs text-gray-400 opacity-70">Receita Total: {formatCurrency((detailedData.performance?.totals?.revenue?.raw || 0) + (detailedData.performance?.totals?.expenses?.raw || 0))}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-gray-500">Despesas Total</p>
                      <p className="font-bold text-red-600">
                        {formatCurrency(detailedData.performance?.totals?.expenses?.raw || 0)}
                      </p>
                    </div>
                  </div>
                  <div className="text-xs text-gray-500 mt-2 text-center">
                    Inclui: Loja + Ponto Extra + VCG
                  </div>
                </div>

                {/* Metas section */}
                <div className="mt-2">
                  <h4 className="font-medium mb-2">Metas Ativas</h4>
                  {detailedData.metas && detailedData.metas.length > 0 ? (
                    <div className="space-y-2">
                      {detailedData.metas.slice(0, 3).map(meta => (
                        <div key={meta.id} className="bg-base-200 p-2 rounded">
                          <div className="flex justify-between items-center">
                            <p className="font-medium">{meta.name}</p>
                            <span className={`text-xs font-bold ${meta.isCompleted ? 'text-success' : 'text-warning'}`}>
                              {meta.achievementPercentage.toFixed(1)}%
                            </span>
                          </div>
                          <div className="w-full bg-gray-300 rounded-full h-1.5 mt-1">
                            <div
                              className={`h-1.5 rounded-full ${meta.isCompleted ? 'bg-success' : 'bg-warning'}`}
                              style={{ width: `${Math.min(meta.achievementPercentage, 100)}%` }}
                            ></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="bg-base-200 p-3 rounded text-center">
                      <p className="text-xs text-gray-500">Nenhuma meta encontrada</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-4 text-gray-500">
                Nenhum detalhe disponível
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

