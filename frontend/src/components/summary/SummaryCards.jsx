import React from 'react';
import { FaCalendarAlt } from 'react-icons/fa';
import { formatCurrency } from '../../utils/formattDateCurrency';

/**
 * Summary cards component for displaying financial summaries
 * @param {Object} props Component props
 * @param {Object} props.summaryData Data for summary cards (today, week, month)
 * @returns {JSX.Element} SummaryCards component
 */
const SummaryCards = ({ summaryData }) => (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4">
        <div className="card bg-base-200 shadow-sm">
            <div className="card-body p-3">
                <h3 className="card-title text-sm flex items-center">
                    <FaCalendarAlt className="mr-2 text-primary" />
                    Hoje
                </h3>
                <p className="text-xl font-bold text-error">{formatCurrency(summaryData.today)}</p>
            </div>
        </div>
        <div className="card bg-base-200 shadow-sm">
            <div className="card-body p-3">
                <h3 className="card-title text-sm flex items-center">
                    <FaCalendarAlt className="mr-2 text-secondary" />
                    Esta Semana
                </h3>
                <p className="text-xl font-bold text-error">{formatCurrency(summaryData.week)}</p>
            </div>
        </div>
        <div className="card bg-base-200 shadow-sm">
            <div className="card-body p-3">
                <h3 className="card-title text-sm flex items-center">
                    <FaCalendarAlt className="mr-2 text-accent" />
                    Este Mês
                </h3>
                <p className="text-xl font-bold text-error">{formatCurrency(summaryData.month)}</p>
            </div>
        </div>
    </div>
);

export default SummaryCards;
