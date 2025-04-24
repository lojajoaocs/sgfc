import express from 'express';

import { validateToken } from '../middleware/auth.js';
import { createCampanha, deleteCampanha, getAllcampanha, getCampanha, updateCampanha } from '../controller/campanha.controller.js';
import { exportCampanhasToExcel } from '../controller/export.controller.js';

const router = express.Router();

router.post("/get-by-id/id", validateToken, getCampanha);
router.get("/all", validateToken, getAllcampanha);
router.post("/create", validateToken, createCampanha)
router.put("/update/id", validateToken, updateCampanha);
router.delete("/delete/id", validateToken, deleteCampanha);

//relatórios
router.get("/export/excel", validateToken, exportCampanhasToExcel);
router.get("/export/pdf", validateToken, exportCampanhasToExcel);
router.post("/export/excel", validateToken, exportCampanhasToExcel);
router.post("/export/pdf", validateToken, exportCampanhasToExcel);

export default router;