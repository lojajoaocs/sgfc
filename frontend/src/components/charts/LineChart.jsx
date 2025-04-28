import React from 'react';
import PropTypes from 'prop-types';
import { Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler } from 'chart.js';
import ChartCard from './ChartCard';

// Register ChartJS components
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

/**
 * A reusable line chart component
 */
export default function LineChart ({ 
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

  const safeData = data || { labels: [], datasets: [] };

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
      <Line data={safeData} options={chartOptions} />
    </ChartCard>
  );
};
