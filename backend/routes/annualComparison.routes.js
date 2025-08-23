import express from 'express';
import { getAnnualComparisonData, getHistoricalDataAvailability } from '../controller/annualComparison.controller.js';
import { validateToken } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(validateToken);

/**
 * @route GET /api/annual-comparison/data
 * @desc Get annual comparison data for charts
 * @query years - Array of years to compare (default: current and previous year)
 * @access Admin
 */
router.get('/data', getAnnualComparisonData);

/**
 * @route GET /api/annual-comparison/availability
 * @desc Check historical data availability for last 4 years
 * @access Admin
 */
router.get('/availability', getHistoricalDataAvailability);

export default router;
