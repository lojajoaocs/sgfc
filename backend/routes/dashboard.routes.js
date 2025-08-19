import express from 'express';
import { validateToken } from '../middleware/auth.js';
import {
    getFinancialSummary,
    getRecentActivity,
    getStorePerformance,
    getUserDashboard,
    getUserMetaProgress,
    getComprehensiveDashboard
} from '../controller/dashboard.controller.js';

import {
    getComprehensiveDashboardAdmin,
    getDashboardSummaryAdmin,
    getDetailedStorePerformanceAdmin,
    getExpenseAnalysisAdmin,
    getMetaAchievementAdmin,
    getPontoExtraPerformanceAdmin,
    getExtraPointDetailsAdmin,
    getRevenueAnalysisAdmin,
    getVendaCorporativaPerformanceAdmin,
    getCorporateSaleDetailsAdmin
} from '../controller/admin.controller.js';

const router = express.Router();

router.use(validateToken);

router.get('/recent-activity', getRecentActivity);
router.get('/financial-summary', getFinancialSummary);
router.get('/store-performance', getStorePerformance);
router.get('/user-dashboard', getUserDashboard);
router.get('/user-meta-progress', getUserMetaProgress);
router.get('/comprehensive', getComprehensiveDashboard);

/* ADMIN ROUTES*/
router.post('/admin/summary', getDashboardSummaryAdmin);
router.post('/admin/detailed-store-performance', getDetailedStorePerformanceAdmin);
router.post('/admin/expense-analysis', getExpenseAnalysisAdmin);
router.post('/admin/revenue-analysis', getRevenueAnalysisAdmin);
router.post('/admin/ponto-extra-performance', getPontoExtraPerformanceAdmin);
router.post('/admin/extra-point-details/:extraPointId', getExtraPointDetailsAdmin);
router.post('/admin/venda-corporativa-performance', getVendaCorporativaPerformanceAdmin);
router.post('/admin/corporate-sale-details/:corporateSaleId', getCorporateSaleDetailsAdmin);
router.post('/admin/meta-achievement', getMetaAchievementAdmin);
router.post('/admin/comprehensive', getComprehensiveDashboardAdmin);

export default router;
