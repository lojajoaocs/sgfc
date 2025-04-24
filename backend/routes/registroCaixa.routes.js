import express from 'express';
//import { authMiddleware } from '../middleware/authMiddleware.js';
import { createManyRegistroCaixa, createRegistroCaixa, deleteManyRegistroCaixa, deleteRegistroCaixa, getAllRegistroCaixa, getRegistroCaixa, getSystemRegistroCaixa, reconcileSystemRegistros, resolveDiscrepancies, updateManyRegistroCaixa, updateRegistroCaixa } from '../controller/registroCaixa.controller.js';
import { validateToken } from '../middleware/auth.js';
import { exportCaixaToExcel, exportCaixaToPDF } from '../controller/export.controller.js';


const router = express.Router();

router.post("/export/excel", validateToken, exportCaixaToExcel);
router.post("/export/pdf", validateToken, exportCaixaToPDF);
router.post("/get-by-id/id", validateToken, getRegistroCaixa);
router.post("/all", validateToken, getAllRegistroCaixa);
router.post("/system", validateToken, getSystemRegistroCaixa);
router.post("/reconcile", validateToken, reconcileSystemRegistros);
router.post("/resolve-discrepancies", validateToken, resolveDiscrepancies);
router.post("/create", validateToken, createRegistroCaixa);
router.post("/create-many", validateToken, createManyRegistroCaixa);
router.put("/update/id", validateToken, updateRegistroCaixa);
router.put("/update-many", validateToken, updateManyRegistroCaixa);
router.delete("/delete/id", validateToken, deleteRegistroCaixa);
router.delete("/delete-many", validateToken, deleteManyRegistroCaixa);

//relatorios
router.post("/export/excel", validateToken, exportCaixaToExcel);
router.post("/export/pdf", validateToken, exportCaixaToPDF);
router.get("/export/excel", validateToken, exportCaixaToExcel);
router.get("/export/pdf", validateToken, exportCaixaToPDF);

export default router;
