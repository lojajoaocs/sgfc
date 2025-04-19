import express from 'express';
import { validateToken } from '../middleware/auth.js';
import { createManyRegistroCaixaVendaCorporativa, createRegistroCaixaVendaCorporativa, deleteManyRegistroCaixaVendaCorporativa, deleteRegistroCaixaVendaCorporativa, getAllRegistroCaixaVendaCorporativa, getRegistroCaixaVendaCorporativa, getSystemRegistroCaixaVendaCorporativa, reconcileSystemRegistros, resolveDiscrepancies, updateManyRegistroCaixaVendaCorporativa, updateRegistroCaixaVendaCorporativa } from '../controller/registroCaixaVendaCorporativa.controller.js';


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

export default router;
