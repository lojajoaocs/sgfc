import express from 'express';
import { validateToken } from '../middleware/auth.js';
import { createManyRegistroCaixaVendaCorporativa, createRegistroCaixaVendaCorporativa, deleteManyRegistroCaixaVendaCorporativa, deleteRegistroCaixaVendaCorporativa, getAllRegistroCaixaVendaCorporativa, getRegistroCaixaVendaCorporativa, getSystemRegistroCaixaVendaCorporativa, reconcileSystemRegistros, resolveDiscrepancies, updateManyRegistroCaixaVendaCorporativa, updateRegistroCaixaVendaCorporativa } from '../controller/registroCaixaVendaCorporativa.controller.js';
import { exportRegistroCaixaPontoExtraToPDF, exportRegistroCaixaVendaCorporativaToExcel } from '../controller/export.controller.js';


const router = express.Router();

router.post("/get-by-id/id", validateToken, getRegistroCaixaVendaCorporativa);
router.post("/all", validateToken, getAllRegistroCaixaVendaCorporativa);
router.post("/system", validateToken, getSystemRegistroCaixaVendaCorporativa);
router.post("/reconcile", validateToken, reconcileSystemRegistros);
router.post("/resolve-discrepancies", validateToken, resolveDiscrepancies);
router.post("/create", validateToken, createRegistroCaixaVendaCorporativa);
router.post("/create-many", validateToken, createManyRegistroCaixaVendaCorporativa);
router.put("/update/id", validateToken, updateRegistroCaixaVendaCorporativa);
router.put("/update-many", validateToken, updateManyRegistroCaixaVendaCorporativa);
router.delete("/delete/id", validateToken, deleteRegistroCaixaVendaCorporativa);
router.delete("/delete-many", validateToken, deleteManyRegistroCaixaVendaCorporativa);

//relatorios
router.post("/export/excel", validateToken, exportRegistroCaixaVendaCorporativaToExcel);
router.post("/export/pdf", validateToken, exportRegistroCaixaPontoExtraToPDF);
router.get("/export/excel", validateToken, exportRegistroCaixaVendaCorporativaToExcel);
router.get("/export/pdf", validateToken, exportRegistroCaixaPontoExtraToPDF);

export default router;
