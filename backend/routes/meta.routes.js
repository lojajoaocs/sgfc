import express from 'express';
import { createMeta, deleteMeta, getAllMeta, getAllMetaActive, getMeta, getMetaIndividualAvailableUser, updateMeta, verifyMetaValorRealizado, autoAdjustMetaValorRealizado } from '../controller/meta.controller.js';
import { validateToken } from '../middleware/auth.js';
import { exportMetasToExcel, exportMetasToPDF } from '../controller/export.controller.js';

const router = express.Router();

router.post("/get-by-id/id", validateToken, getMeta);
router.get("/all", validateToken, getAllMeta);
router.get("/all/active", validateToken, getAllMetaActive);
router.post("/all-user-available/id", validateToken, getMetaIndividualAvailableUser);
router.post("/create", validateToken, createMeta);
router.put("/update/id", validateToken, updateMeta);
router.delete("/delete/id", validateToken, deleteMeta);

// Verification endpoints
router.post("/verify-valor-realizado/:metaId", validateToken, verifyMetaValorRealizado);
router.post("/auto-adjust-valor-realizado/:metaId", validateToken, autoAdjustMetaValorRealizado);

//relatorios
router.get("/export/pdf", validateToken, exportMetasToPDF);
router.get("/export/excel", validateToken, exportMetasToExcel);
router.post("/export/pdf", validateToken, exportMetasToPDF);
router.post("/export/excel", validateToken, exportMetasToExcel);  

export default router;
