import React from 'react';
import PropTypes from 'prop-types';
import { FaArrowUp, FaArrowDown, FaInfoCircle } from 'react-icons/fa';
import { Tooltip } from 'react-tooltip';

/**
 * A reusable card for displaying statistics with comparison to previous period
 */
export default function StatCard ({
  title,
  value,
  icon,
  previousValue,
  percentChange,
  description,
  isLoading,
  isPositiveGood = true,
  className = '',
  valueColor = 'text-primary',
  iconColor = 'text-primary'
}) {
  // Calculate percent change if not provided but previous value is available
  let calculatedPercentChange = percentChange;
  
  if (previousValue !== undefined && percentChange === undefined) {
    // Convert string values to numbers if needed
    const numValue = typeof value === 'string' ? parseFloat(value.replace(/[^\d.-]/g, '')) : value || 0;
    const numPrevValue = typeof previousValue === 'string' ? parseFloat(previousValue.replace(/[^\d.-]/g, '')) : previousValue || 0;
    
    if (numPrevValue !== 0) {
      calculatedPercentChange = ((numValue - numPrevValue) / Math.abs(numPrevValue)) * 100;
    } else if (numValue !== 0) {
      calculatedPercentChange = 100; // If previous was 0 and current is not, that's a 100% increase
    } else {
      calculatedPercentChange = 0; // Both are 0, no change
    }
  }

  // Determine if change is positive or negative
  const isPositive = calculatedPercentChange > 0;
  
  // Determine if the change is good or bad based on isPositiveGood
  const isGood = isPositiveGood ? isPositive : !isPositive;

  return (
    <div className={`card bg-base-100 shadow-lg ${className}`}>
      <div className="card-body p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="card-title text-base">{title}</h3>
            {description && (
              <>
                <FaInfoCircle 
                  className="text-gray-400 cursor-help ml-1" 
                  data-tooltip-id={`tooltip-${title.replace(/\s+/g, '-').toLowerCase()}`}
                  data-tooltip-content={description}
                />
                <Tooltip id={`tooltip-${title.replace(/\s+/g, '-').toLowerCase()}`} />
              </>
            )}
          </div>
          {icon && <div className={iconColor}>{icon}</div>}
        </div>
        
        {isLoading ? (
          <div className="flex items-center justify-center h-12">
            <span className="loading loading-spinner loading-md"></span>
          </div>
        ) : (
          <>
            <p className={`text-2xl font-bold ${valueColor}`}>{value || '0'}</p>
            
            {calculatedPercentChange !== undefined && (
              <div className="flex items-center mt-1 text-sm">
                {isPositive ? (
                  <FaArrowUp className={`mr-1 ${isGood ? 'text-success' : 'text-error'}`} />
                ) : calculatedPercentChange < 0 ? (
                  <FaArrowDown className={`mr-1 ${isGood ? 'text-success' : 'text-error'}`} />
                ) : null}
                <span className={isGood ? 'text-success' : 'text-error'}>
                  {Math.abs(calculatedPercentChange).toFixed(1)}%
                </span>
                <span className="text-gray-500 ml-1">vs. período anterior</span>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

StatCard.propTypes = {
  title: PropTypes.string.isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  icon: PropTypes.node,
  previousValue: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  percentChange: PropTypes.number,
  description: PropTypes.string,
  isLoading: PropTypes.bool,
  isPositiveGood: PropTypes.bool,
  className: PropTypes.string,
  valueColor: PropTypes.string,
  iconColor: PropTypes.string
};
