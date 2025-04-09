import React from 'react';

/**
 * Date filter buttons component for filtering data by time periods
 * @param {Object} props Component props
 * @param {string} props.activeFilter Currently active filter
 * @param {Function} props.onChange Function to call when filter changes
 * @returns {JSX.Element} DateFilterButtons component
 */
const DateFilterButtons = ({ activeFilter, onChange }) => {
    return (
        <div className="flex flex-wrap gap-1 justify-center mb-2">
            <button
                className={`btn btn-xs ${activeFilter === 'all'
                    ? 'bg-white border-white text-base-200'
                    : 'btn-outline'}`}
                onClick={() => onChange('all')}
            >
                Todos
            </button>
            <button
                className={`btn btn-xs ${activeFilter === 'today'
                    ? 'bg-white border-white text-base-200'
                    : 'btn-outline'}`}
                onClick={() => onChange('today')}
            >
                Hoje
            </button>
            <button
                className={`btn btn-xs ${activeFilter === 'yesterday'
                    ? 'bg-white border-white text-base-200'
                    : 'btn-outline'}`}
                onClick={() => onChange('yesterday')}
            >
                Ontem
            </button>
            <button
                className={`btn btn-xs ${activeFilter === 'thisWeek'
                    ? 'bg-white border-white text-base-200'
                    : 'btn-outline'}`}
                onClick={() => onChange('thisWeek')}
            >
                Esta Semana
            </button>
            <button
                onClick={() => onChange('last10')}
                className={`btn btn-xs ${activeFilter === 'last10' ? 'bg-white border-white text-base-200'
                    : 'btn-outline'}`}
            >
                Últimos 10 dias
            </button>
            <button
                className={`btn btn-xs ${activeFilter === 'thisMonth'
                    ? 'bg-white border-white text-base-200'
                    : 'btn-outline'}`}
                onClick={() => onChange('thisMonth')}
            >
                Este Mês
            </button>
        </div>
    );
};

export default DateFilterButtons;
