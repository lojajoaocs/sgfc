import React from 'react';
import { FaCalendarDay, FaCalendarWeek, FaCalendarAlt } from 'react-icons/fa';
import { formatCurrency } from '../../utils/formattDateCurrency';

export default function SummaryCards({ summaryData, isIncome = false }) {
  // Determine the color class based on isIncome prop
  const valueColorClass = isIncome ? 'text-primary' : 'text-error';

  return (
    <div className="w-full max-w-6xl mb-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {/* Today Card */}
        <div className="card bg-base-200 shadow-sm">
          <div className="card-body p-3">
            <h3 className="card-title text-sm flex items-center">
              <FaCalendarDay className="mr-2 text-primary" />
              Hoje
            </h3>
            <p className={`text-xl font-bold ${valueColorClass}`}>{formatCurrency(summaryData.today)}</p>
          </div>
        </div>

        {/* This Week Card */}
        <div className="card bg-base-200 shadow-sm">
          <div className="card-body p-3">
            <h3 className="card-title text-sm flex items-center">
              <FaCalendarWeek className="mr-2 text-secondary" />
              Esta Semana
            </h3>
            <p className={`text-xl font-bold ${valueColorClass}`}>{formatCurrency(summaryData.week)}</p>
          </div>
        </div>

        {/* This Month Card */}
        <div className="card bg-base-200 shadow-sm">
          <div className="card-body p-3">
            <h3 className="card-title text-sm flex items-center">
              <FaCalendarAlt className="mr-2 text-accent" />
              Este Mês
            </h3>
            <p className={`text-xl font-bold ${valueColorClass}`}>{formatCurrency(summaryData.month)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
