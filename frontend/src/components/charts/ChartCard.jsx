import React from 'react';
import PropTypes from 'prop-types';
import { FaExpand, FaDownload, FaInfoCircle } from 'react-icons/fa';
import { Tooltip } from 'react-tooltip';

/**
 * A reusable card component for displaying charts with a title, actions, and optional description
 */
const ChartCard = ({ 
  title, 
  icon, 
  children, 
  description, 
  isLoading, 
  onExpand, 
  onExport, 
  className = '',
  height = '300px'
}) => {
  return (
    <div className={`card bg-base-100 shadow-lg ${className}`}>
      <div className="card-body p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            {icon && <span className="text-primary">{icon}</span>}
            <h3 className="card-title text-lg">{title}</h3>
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
          <div className="flex gap-2">
            {onExport && (
              <button 
                className="btn btn-sm btn-ghost" 
                onClick={onExport}
                aria-label="Export data"
              >
                <FaDownload />
              </button>
            )}
            {onExpand && (
              <button 
                className="btn btn-sm btn-ghost" 
                onClick={onExpand}
                aria-label="Expand chart"
              >
                <FaExpand />
              </button>
            )}
          </div>
        </div>
        
        <div className="relative" style={{ height }}>
          {isLoading ? (
            <div className="absolute inset-0 flex items-center justify-center bg-base-200 bg-opacity-50 rounded-lg">
              <span className="loading loading-spinner loading-md"></span>
            </div>
          ) : (
            children || (
              <div className="absolute inset-0 flex items-center justify-center bg-base-200 bg-opacity-20 rounded-lg">
                <p className="text-gray-500">No data available</p>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};

ChartCard.propTypes = {
  title: PropTypes.string.isRequired,
  icon: PropTypes.node,
  children: PropTypes.node,
  description: PropTypes.string,
  isLoading: PropTypes.bool,
  onExpand: PropTypes.func,
  onExport: PropTypes.func,
  className: PropTypes.string,
  height: PropTypes.string
};

export default ChartCard;
