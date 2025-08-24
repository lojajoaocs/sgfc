import { useQuery } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { errorToastObject } from '../utils/toastObject';
import { instance } from '../services/axios';
import { usePermissions } from './usePermissions';
import { useMemo } from 'react';

/**
 * OPTIMIZED Dashboard Hook
 * - Single API call for all dashboard data
 * - Better error handling
 * - Reduced bundle size
 */

// Single API call to get all dashboard data
const fetchComprehensiveDashboard = async () => {
  try {
    // Try the new comprehensive endpoint first
    const response = await instance.get('dashboard/comprehensive');
    return response.data;
  } catch (error) {
    console.error('Error fetching comprehensive dashboard:', error);
    
    // Fallback to individual endpoints if comprehensive fails
    try {
      const [activity, financial, performance, userDashboard, metaProgress] = await Promise.all([
        instance.get('dashboard/recent-activity').catch(() => ({ data: [] })),
        instance.get('dashboard/financial-summary').catch(() => ({ data: { today: '0', week: '0', month: '0' } })),
        instance.get('dashboard/store-performance').catch(() => ({ data: [] })),
        instance.get('dashboard/user-dashboard').catch(() => ({ data: null })),
        instance.get('dashboard/user-meta-progress').catch(() => ({ data: { metaIndividual: null } }))
      ]);

      return {
        recentActivities: activity.data,
        financialSummary: financial.data,
        storePerformance: performance.data,
        user: userDashboard.data?.user || null,
        userMetaProgress: metaProgress.data,
        timestamp: new Date().toISOString()
      };
    } catch (fallbackError) {
      console.error('Fallback also failed:', fallbackError);
      throw error;
    }
  }
};

export const useDashboardOptimized = (options = {}) => {
  const { checkPermission, isLoading: permissionsLoading } = usePermissions();
  
  // Check permissions
  const hasAdminAccess = useMemo(() => 
    checkPermission(['ADMIN', 'ALL-USERS']),
    [checkPermission]
  );

  const canViewFinancialSummary = useMemo(() =>
    checkPermission(['ADMIN', 'ALL-REGISTRO-CAIXA-VIEW', 'REGISTRO-CAIXA-VIEW']),
    [checkPermission]
  );

  const canViewStorePerformance = useMemo(() =>
    checkPermission(['ADMIN', 'ALL-STORE', 'VIEW-STORE-SUMMARY']),
    [checkPermission]
  );

  const canViewRecentActivity = useMemo(() =>
    checkPermission(['ADMIN', 'VIEW-RECENT-ACTIVITY']),
    [checkPermission]
  );

  // Check if user has any dashboard permissions
  const canViewDashboard = useMemo(() =>
    hasAdminAccess || canViewFinancialSummary || canViewStorePerformance || canViewRecentActivity,
    [hasAdminAccess, canViewFinancialSummary, canViewStorePerformance, canViewRecentActivity]
  );

  // Default options
  const opts = {
    initialFetch: true,
    staleTime: 5 * 60 * 1000, // 5 minutes
    ...options
  };

  // Single query for all dashboard data - only enable if user has permissions
  const {
    data: dashboardData,
    isLoading,
    error,
    refetch
  } = useQuery({
    queryKey: ['dashboard', 'comprehensive'],
    queryFn: fetchComprehensiveDashboard,
    staleTime: opts.staleTime,
    enabled: opts.initialFetch && canViewDashboard && !permissionsLoading,
    retry: (failureCount, error) => {
      // Don't retry if it's a permission error (401/403)
      if (error?.response?.status === 401 || error?.response?.status === 403) {
        return false;
      }
      return failureCount < 3;
    },
    onError: (error) => {
      // Only show error toast if it's not a permission issue
      if (error?.response?.status !== 401 && error?.response?.status !== 403) {
        console.error('Failed to fetch dashboard data:', error);
        toast.error('Falha ao carregar dados do dashboard', errorToastObject);
      }
    }
  });

  // Process activities with relative time
  const processedActivities = useMemo(() => {
    if (!dashboardData?.recentActivities) return [];
    
    return dashboardData.recentActivities.map(activity => ({
      ...activity,
      relativeTime: formatRelativeTime(activity.date)
    }));
  }, [dashboardData?.recentActivities]);

  // Format relative time for activities
  const formatRelativeTime = (date) => {
    const now = new Date();
    const activityDate = new Date(date);
    const diffMs = now - activityDate;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffSec < 60) return 'agora mesmo';
    if (diffMin < 60) return `${diffMin} min atrás`;
    if (diffHour < 24) return `${diffHour} h atrás`;
    if (diffDay < 7) return `${diffDay} dias atrás`;

    return activityDate.toLocaleDateString('pt-BR');
  };

  return {
    // Data - extracted from comprehensive response
    recentActivity: processedActivities,
    financialSummary: dashboardData?.financialSummary || { today: '0', week: '0', month: '0' },
    storePerformance: dashboardData?.storePerformance || [],
    userDashboard: dashboardData?.user || null,
    userMetaProgress: dashboardData?.userMetaProgress || null,
    
    // Raw dashboard data
    dashboardData,
    
    // Access control
    hasAdminAccess,
    canViewFinancialSummary,
    canViewStorePerformance,
    canViewRecentActivity,
    
    // Loading and error states
    isLoading,
    error,
    
    // Refetch function
    refetchAll: refetch,
    
    // Utility functions
    formatRelativeTime
  };
};

// Backward compatibility - keep the old hook name
export const useDashboard = useDashboardOptimized;

// Export optimized service
export const dashboardService = {
  getComprehensiveDashboard: fetchComprehensiveDashboard
};
