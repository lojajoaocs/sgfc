import { useQuery } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { errorToastObject } from '../utils/toastObject';
import { instance } from '../services/axios';
import { usePermissions } from './usePermissions';
import { useMemo } from 'react';

// API functions
const fetchRecentActivity = async () => {
    try {
        const response = await instance.get('dashboard/recent-activity');
        return response.data;
    } catch (error) {
        console.error('Error fetching recent activity:', error);
        throw error;
    }
};

const fetchFinancialSummary = async () => {
    try {
        const response = await instance.get('dashboard/financial-summary');
        return response.data;
    } catch (error) {
        console.error('Error fetching financial summary:', error);
        throw error;
    }
};

const fetchStorePerformance = async () => {
    try {
        const response = await instance.get('dashboard/store-performance');
        return response.data;
    } catch (error) {
        console.error('Error fetching store performance:', error);
        throw error;
    }
};

const fetchUserDashboard = async () => {
    try {
        const response = await instance.get('dashboard/user-dashboard');
        return response.data;
    } catch (error) {
        console.error('Error fetching user dashboard:', error);
        throw error;
    }
};

const fetchUserMetaProgress = async () => {
    try {
        const response = await instance.get('dashboard/user-meta-progress');
        return response.data;
    } catch (error) {
        console.error('Error fetching user meta progress:', error);
        throw error;
    }
};

export const useDashboard = (options = {}) => {
    const { checkPermission } = usePermissions();

    // Check if user has admin or view-all-menu permissions
    const hasAdminAccess = useMemo(() =>
        checkPermission(['ADMIN', 'ALL-USERS']),
        [checkPermission]
    );

    // Default options
    const opts = {
        initialFetch: true,
        staleTime: 5 * 60 * 1000, // 5 minutes
        ...options
    };

    // Query for recent activity
    const {
        data: recentActivity = [],
        isLoading: isLoadingActivity,
        error: activityError,
        refetch: refetchActivity
    } = useQuery({
        queryKey: ['dashboard', 'recentActivity'],
        queryFn: fetchRecentActivity,
        staleTime: opts.staleTime,
        enabled: opts.initialFetch,
        onError: (error) => {
            console.error('Failed to fetch recent activity:', error);
            toast.error('Falha ao carregar atividades recentes', errorToastObject);
        }
    });

    // Query for financial summary (only for admins)
    const {
        data: financialSummary = { today: 0, week: 0, month: 0 },
        isLoading: isLoadingFinancial,
        error: financialError,
        refetch: refetchFinancial
    } = useQuery({
        queryKey: ['dashboard', 'financialSummary'],
        queryFn: fetchFinancialSummary,
        staleTime: opts.staleTime,
        enabled: opts.initialFetch && hasAdminAccess,
        onError: (error) => {
            console.error('Failed to fetch financial summary:', error);
            toast.error('Falha ao carregar resumo financeiro', errorToastObject);
        }
    });

    // Query for store performance (only for admins)
    const {
        data: storePerformance = [],
        isLoading: isLoadingStores,
        error: storesError,
        refetch: refetchStores
    } = useQuery({
        queryKey: ['dashboard', 'storePerformance'],
        queryFn: fetchStorePerformance,
        staleTime: opts.staleTime,
        enabled: opts.initialFetch && hasAdminAccess,
        onError: (error) => {
            console.error('Failed to fetch store performance:', error);
            toast.error('Falha ao carregar desempenho das lojas', errorToastObject);
        }
    });

    // Query for user dashboard
    const {
        data: userDashboard = null,
        isLoading: isLoadingUserDashboard,
        error: userDashboardError,
        refetch: refetchUserDashboard
    } = useQuery({
        queryKey: ['dashboard', 'userDashboard'],
        queryFn: fetchUserDashboard,
        staleTime: opts.staleTime,
        enabled: opts.initialFetch,
        onError: (error) => {
            console.error('Failed to fetch user dashboard:', error);
            toast.error('Falha ao carregar dashboard do usuário', errorToastObject);
        }
    });

    // Query for user meta progress
    const {
        data: userMetaProgress = null,
        isLoading: isLoadingUserMetaProgress,
        error: userMetaProgressError,
        refetch: refetchUserMetaProgress
    } = useQuery({
        queryKey: ['dashboard', 'userMetaProgress'],
        queryFn: fetchUserMetaProgress,
        staleTime: opts.staleTime,
        enabled: opts.initialFetch,
        onError: (error) => {
            console.error('Failed to fetch user meta progress:', error);
            toast.error('Falha ao carregar progresso da meta', errorToastObject);
        }
    });

    // Combined loading state
    const isLoading =
        isLoadingActivity ||
        (hasAdminAccess && (isLoadingFinancial || isLoadingStores)) ||
        isLoadingUserDashboard ||
        isLoadingUserMetaProgress;

    // Combined error state
    const error =
        activityError ||
        (hasAdminAccess && (financialError || storesError)) ||
        userDashboardError ||
        userMetaProgressError;

    // Refetch all data
    const refetchAll = () => {
        refetchActivity();
        if (hasAdminAccess) {
            refetchFinancial();
            refetchStores();
        }
        refetchUserDashboard();
        refetchUserMetaProgress();
    };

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

    // Process activities with relative time
    const processedActivities = useMemo(() => {
        if (!recentActivity || recentActivity.length === 0) return [];

        return recentActivity.map(activity => ({
            ...activity,
            relativeTime: formatRelativeTime(activity.date)
        }));
    }, [recentActivity]);

    return {
        // Data
        recentActivity: processedActivities,
        financialSummary,
        storePerformance,
        userDashboard,
        userMetaProgress,

        // Access control
        hasAdminAccess,

        // Loading states
        isLoading,
        isLoadingActivity,
        isLoadingFinancial,
        isLoadingStores,
        isLoadingUserDashboard,
        isLoadingUserMetaProgress,

        // Error states
        error,
        activityError,
        financialError,
        storesError,
        userDashboardError,
        userMetaProgressError,

        // Refetch functions
        refetchActivity,
        refetchFinancial,
        refetchStores,
        refetchUserDashboard,
        refetchUserMetaProgress,
        refetchAll,

        // Utility functions
        formatRelativeTime
    };
};

// Export standalone service for components that don't use hooks
export const dashboardService = {
    getRecentActivity: fetchRecentActivity,
    getFinancialSummary: fetchFinancialSummary,
    getStorePerformance: fetchStorePerformance,
    getUserDashboard: fetchUserDashboard,
    getUserMetaProgress: fetchUserMetaProgress
};
