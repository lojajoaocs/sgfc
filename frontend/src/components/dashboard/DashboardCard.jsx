import React, { useEffect } from 'react';
import { FaArrowUp, FaArrowDown } from 'react-icons/fa';

export default function DashboardCard({ 
    title, 
  value, 
  icon, 
  change = 0, 
  changeLabel = '', 
  subtitle = '', 
  color = 'bg-gradient-to-br from-primary to-primary-focus',
  isPercentage = false
}) {
  // Log props for debugging
  useEffect(() => {
    console.log('DashboardCard props:', { title, value, icon, change, changeLabel, subtitle, color, isPercentage });
  }, [title, value, icon, change, changeLabel, subtitle, color, isPercentage]);

  // Ensure change is a number
  const numericChange = typeof change === 'string' ? parseFloat(change) : change || 0;
  
  return (
    <div className="card overflow-hidden shadow-lg">
      <div className={`card-body p-6 text-white ${color}`}>
        <div className="flex justify-between items-start">
          <div>
            <h2 className="card-title text-white opacity-90 text-lg font-medium mb-1">{title}</h2>
            <p className="text-2xl font-bold">{value}</p>
            {subtitle && <div className="text-xs opacity-80 mt-1">{subtitle}</div>}
          </div>
          <div className="p-3 rounded-full bg-white bg-opacity-20">
            {icon}
          </div>
        </div>
        
        {changeLabel && (
          <div className="mt-4 flex items-center text-sm">
            <div className={`flex items-center ${numericChange >= 0 ? 'text-green-200' : 'text-red-200'}`}>
              {numericChange >= 0 ? <FaArrowUp className="mr-1" /> : <FaArrowDown className="mr-1" />}
              <span className="font-medium">
                {Math.abs(numericChange).toFixed(isPercentage ? 1 : 2)}{isPercentage ? '%' : ''}
              </span>
            </div>
            <span className="ml-2 opacity-80">{changeLabel}</span>
          </div>
        )}
      </div>
    </div>
  );
};
