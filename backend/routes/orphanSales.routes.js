import express from 'express';
import { 
    getOrphanSalesByColaboradorAndDateRange, 
    linkOrphanSalesToMeta, 
    checkForOrphanSalesInPeriod 
} from '../controller/orphanSales.controller.js';
import { validateToken } from '../middleware/auth.js';

const router = express.Router();

// Get orphan sales by colaborador and date range
router.post("/by-colaborador-and-date", validateToken, getOrphanSalesByColaboradorAndDateRange);

// Link orphan sales to a meta individual
router.post("/link-to-meta", validateToken, linkOrphanSalesToMeta);

// Check for orphan sales in a period (used when creating/updating meta individual)
router.post("/check-in-period", validateToken, checkForOrphanSalesInPeriod);

export default router;
