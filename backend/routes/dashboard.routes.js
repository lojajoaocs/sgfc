import express from 'express';
import { validateToken } from '../middleware/auth.js';
import {
    getFinancialSummary,
    getRecentActivity,
    getStorePerformance,
    getUserDashboard,
    getUserMetaProgress
} from '../controller/dashboard.controller.js';
import { getDashboardSummaryAdmin, getStorePerformanceAdmin, getUserPerformanceAdmin } from '../controller/admin.controller.js';

const router = express.Router();

router.use(validateToken);

router.get('/recent-activity', getRecentActivity);
router.get('/financial-summary', getFinancialSummary);
router.get('/store-performance', getStorePerformance);
router.get('/user-dashboard', getUserDashboard);
router.get('/user-meta-progress', getUserMetaProgress);

/* ADMIN ROUTES*/
router.post('/admin/summary', getDashboardSummaryAdmin);
router.post('/admin/store-performance', getStorePerformanceAdmin);
router.post('/admin/user-performance', getUserPerformanceAdmin);

export default router;
