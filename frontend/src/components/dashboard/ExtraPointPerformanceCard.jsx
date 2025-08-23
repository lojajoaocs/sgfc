import React from 'react';
import { FaStore, FaChevronDown, FaChevronRight, FaMoneyBillWave, FaMapMarkerAlt, FaExternalLinkAlt, FaExclamationTriangle, FaInfoCircle } from 'react-icons/fa';
import { GiExpense } from 'react-icons/gi';
import { formatCurrency } from '../../utils/formattDateCurrency';
import Loading from '../Loading';

export default function ExtraPointPerformanceCard({ storeGroup, isSelected, onSelect, isLoading }) {
  
  // Handle null or undefined storeGroup
  if (!storeGroup) {
    return null;
  }

  // Ensure we have numeric values for store totals
  const totalRevenue = typeof storeGroup.totalRevenue === 'object' ? storeGroup.totalRevenue.raw :
    (typeof storeGroup.totalRevenue === 'number' ? storeGroup.totalRevenue : 0);

  const totalExpenses = typeof storeGroup.totalExpenses === 'object' ? storeGroup.totalExpenses.raw :
    (typeof storeGroup.totalExpenses === 'number' ? storeGroup.totalExpenses : 0);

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
              <h3 className="font-bold">{storeGroup.storeName}</h3>
              <p className="text-sm text-gray-500">
                {storeGroup.extraPointsCount} ponto{storeGroup.extraPointsCount !== 1 ? 's' : ''} extra{storeGroup.extraPointsCount !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center">
            {isSelected ? <FaChevronDown /> : <FaChevronRight />}
          </div>
        </div>

        {/* Store Totals Metrics - Only Revenue and Expenses */}
        <div className="grid grid-cols-2 gap-4 mt-4">
          <div className="text-center">
            <div className="stat-value text-sm text-green-600">
              {formatCurrency(totalRevenue)}
            </div>
            <div className="stat-desc">Receita</div>
            <div className="text-xs text-gray-400 opacity-70 mt-1">Receita Total: {formatCurrency(totalRevenue + totalExpenses)}</div>
          </div>
          <div className="text-center">
            <div className="stat-value text-sm text-red-600">
              {formatCurrency(totalExpenses)}
            </div>
            <div className="stat-desc">Despesas Total</div>
          </div>
        </div>

        {/* Detailed View - Individual Extra Points */}
        {isSelected && (
          <div className="mt-4 border-t pt-4">
            {isLoading ? (
              <div className="flex justify-center">
                <Loading size="sm" />
              </div>
            ) : storeGroup.hasExtraPoints ? (
              <div className="space-y-3">
                <h4 className="font-semibold text-base-content flex items-center">
                  <FaMapMarkerAlt className="mr-2 text-secondary" />
                  Pontos Extras
                </h4>
                
                <div className="space-y-2">
                  {storeGroup.extraPoints.map((extraPoint, index) => (
                    <div key={index} className="p-3 bg-base-200 rounded-lg">
                      <div className="flex justify-between items-start">
                        <div>
                          <h5 className="font-medium text-sm">{extraPoint.name}</h5>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-2 mt-2">
                        <div className="text-center">
                          <div className="text-xs text-green-600 font-medium">
                            {formatCurrency(extraPoint.revenue?.raw || 0)}
                          </div>
                          <div className="text-xs text-gray-500">Receita</div>
                        </div>
                        <div className="text-center">
                          <div className="text-xs text-red-600 font-medium">
                            {formatCurrency(extraPoint.expenses?.raw || 0)}
                          </div>
                          <div className="text-xs text-gray-500">Despesas</div>
                        </div>
                      </div>
                      
                      {/* Show categories if available */}
                      {extraPoint.revenueCount > 0 && (
                        <div className="text-xs text-gray-400 mt-1">
                          {extraPoint.revenueCount} receita{extraPoint.revenueCount !== 1 ? 's' : ''}
                          {extraPoint.expensesCount > 0 && `, ${extraPoint.expensesCount} despesa${extraPoint.expensesCount !== 1 ? 's' : ''}`}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Quick Action */}
                <div className="flex justify-end pt-2">
                  <button className="btn btn-xs btn-outline btn-primary">
                    <FaExternalLinkAlt className="mr-1" />
                    Ver Detalhes
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center text-gray-500">
                <FaInfoCircle className="mx-auto mb-2" />
                <p className="text-sm">Nenhum ponto extra cadastrado</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
