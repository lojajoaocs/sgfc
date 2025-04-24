import express from 'express';
import { validateToken } from '../middleware/auth.js';
import { createManyRegistroCaixaPontoExtra, createRegistroCaixaPontoExtra, deleteManyRegistroCaixaPontoExtra, deleteRegistroCaixaPontoExtra, getAllRegistroCaixaPontoExtra, getRegistroCaixaPontoExtra, getSystemRegistroCaixaPontoExtra, reconcileSystemRegistros, resolveDiscrepancies, updateManyRegistroCaixaPontoExtra, updateRegistroCaixaPontoExtra } from '../controller/registroCaixaPontoExtra.controller.js';
import { exportRegistroCaixaPontoExtraToExcel, exportRegistroCaixaPontoExtraToPDF } from '../controller/export.controller.js';


const router = express.Router();

router.post("/get-by-id/id", validateToken, getRegistroCaixaPontoExtra);
router.post("/all", validateToken, getAllRegistroCaixaPontoExtra);
router.post("/system", validateToken, getSystemRegistroCaixaPontoExtra);
router.post("/reconcile", validateToken, reconcileSystemRegistros);
router.post("/resolve-discrepancies", validateToken, resolveDiscrepancies);
router.post("/create", validateToken, createRegistroCaixaPontoExtra);
router.post("/create-many", validateToken, createManyRegistroCaixaPontoExtra);
router.put("/update/id", validateToken, updateRegistroCaixaPontoExtra);
router.put("/update-many", validateToken, updateManyRegistroCaixaPontoExtra);
router.delete("/delete/id", validateToken, deleteRegistroCaixaPontoExtra);
router.delete("/delete-many", validateToken, deleteManyRegistroCaixaPontoExtra);

//relatorios
router.post("/export/excel", validateToken, exportRegistroCaixaPontoExtraToExcel);
router.post("/export/pdf", validateToken, exportRegistroCaixaPontoExtraToPDF);
router.get("/export/excel", validateToken, exportRegistroCaixaPontoExtraToExcel);
router.get("/export/pdf", validateToken, exportRegistroCaixaPontoExtraToPDF);


export default router;
