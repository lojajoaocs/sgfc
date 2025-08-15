import React from 'react';
import PropTypes from 'prop-types';
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import ChartCard from './ChartCard';

// Register ChartJS components
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

/**
 * A reusable bar chart component
 */
export default function BarChart ({ 
  title,
  icon,
  data,
  options,
  description,
  isLoading,
  onExpand,
  onExport,
  className,
  height
}) {
  const defaultOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
      },
    },
    scales: {
      y: {
        beginAtZero: true
      }
    }
  };

  const chartOptions = { ...defaultOptions, ...options };

  // Create a safe default data structure if data is invalid
  const isValidData = data && 
                     data.labels && 
                     Array.isArray(data.labels) && 
                     data.datasets && 
                     Array.isArray(data.datasets) && 
                     data.datasets.length > 0;

  const safeData = isValidData ? data : { 
    labels: ['No Data'], 
    datasets: [{ 
      label: 'No Data Available', 
      data: [0], 
      backgroundColor: 'rgba(200, 200, 200, 0.5)' 
    }] 
  };

  return (
    <ChartCard
      title={title}
      icon={icon}
      description={description}
      isLoading={isLoading}
      onExpand={onExpand}
      onExport={onExport}
      className={className}
      height={height}
    >
      <Bar data={safeData} options={chartOptions} />
    </ChartCard>
  );
};

BarChart.propTypes = {
  title: PropTypes.string.isRequired,
  icon: PropTypes.node,
  data: PropTypes.object,
  options: PropTypes.object,
  description: PropTypes.string,
  isLoading: PropTypes.bool,
  onExpand: PropTypes.func,
  onExport: PropTypes.func,
  className: PropTypes.string,
  height: PropTypes.string
};
