import React from 'react';
import { FaBullseye, FaCheckCircle, FaTimesCircle, FaExclamationTriangle } from 'react-icons/fa';
import { formatCurrency } from '../../utils/formattDateCurrency';

export default function MetaProgressCard({ meta, onClick }) {
  // Handle null or undefined meta
  if (!meta) {
    return null;
  }

  // Ensure we have numeric values
  const target = meta.target?.raw
    ? meta.target.raw / 100
    : typeof meta.target === 'string'
      ? parseFloat(meta.target.replace(/[^\d,-]/g, '').replace(',', '.'))
      : meta.target || 0;

  const achieved = meta.achieved?.raw
    ? meta.achieved.raw / 100
    : typeof meta.achieved === 'string'
      ? parseFloat(meta.achieved.replace(/[^\d,-]/g, '').replace(',', '.'))
      : meta.achieved || 0;

  const percentage = meta.achievementPercentage || (target > 0 ? (achieved / target) * 100 : 0);

  // Determine status color
  const getStatusColor = () => {
    if (!meta.hasMeta && meta.hasMeta !== undefined) return 'bg-base-300'; // No meta - Gray
    if (percentage >= 169) return 'bg-error';    // Desafio - Red
    if (percentage >= 130) return 'bg-warning';  // Super Meta - Yellow
    if (percentage >= 100) return 'bg-success';  // Meta - Green
    if (percentage >= 80) return 'bg-info';      // Próxima - Blue
    return 'bg-base-300';  // Em Progresso - Gray
  };

  return (
    <div
      className="card bg-base-100 shadow-lg hover:shadow-xl transition-all cursor-pointer"
      onClick={onClick}
    >
      <div className="card-body p-5">
        <div className="flex justify-between items-start mb-3">
          <div>
            <h3 className="font-bold text-lg">{meta.name}</h3>
            <p className="text-sm text-gray-500">{meta.store}</p>
          </div>
          <div className="badge badge-lg p-3">
            {!meta.hasMeta && meta.hasMeta !== undefined ? (
              <FaExclamationTriangle className="text-warning" />
            ) : meta.isCompleted ? (
              <FaCheckCircle className="text-success" />
            ) : (
              <FaTimesCircle className="text-error" />
            )}
          </div>
        </div>

        <div className="mb-3">
          <div className="flex justify-between text-sm mb-1">
            <span>Progresso</span>
            <span className="font-medium">{percentage.toFixed(1)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2.5">
            <div
              className={`h-2.5 rounded-full ${getStatusColor()}`}
              style={{ width: `${Math.min(percentage, 100)}%` }}
            ></div>
          </div>
        </div>

        {!meta.hasMeta && meta.hasMeta !== undefined ? (
          <div className="text-center p-3 bg-base-200 rounded">
            <p className="text-sm text-gray-500">Sem meta atribuída no período</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="bg-base-200 p-2 rounded">
              <p className="text-xs text-gray-500">Meta</p>
              <p className="font-bold">{formatCurrency(target)}</p>
            </div>
            <div className="bg-base-200 p-2 rounded">
              <p className="text-xs text-gray-500">Realizado</p>
              <p className="font-bold">{formatCurrency(achieved)}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};