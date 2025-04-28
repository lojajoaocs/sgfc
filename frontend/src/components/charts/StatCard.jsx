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
  if (previousValue !== undefined && percentChange === undefined && previousValue !== 0) {
    calculatedPercentChange = ((value - previousValue) / Math.abs(previousValue)) * 100;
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
            <p className={`text-2xl font-bold ${valueColor}`}>{value}</p>
            
            {calculatedPercentChange !== undefined && (
              <div className="flex items-center mt-1 text-sm">
                {isPositive ? (
                  <FaArrowUp className={`mr-1 ${isGood ? 'text-success' : 'text-error'}`} />
                ) : (
                  <FaArrowDown className={`mr-1 ${isGood ? 'text-success' : 'text-error'}`} />
                )}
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
