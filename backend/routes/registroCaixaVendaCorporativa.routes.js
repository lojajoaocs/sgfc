import express from 'express';
//import { authMiddleware } from '../middleware/authMiddleware.js';
import { createManyRegistroCaixa, createRegistroCaixa, deleteManyRegistroCaixa, deleteRegistroCaixa, getAllRegistroCaixa, getRegistroCaixa, getSystemRegistroCaixa, reconcileSystemRegistros, resolveDiscrepancies, updateManyRegistroCaixa, updateRegistroCaixa } from '../controller/registroCaixa.controller.js';
import { validateToken } from '../middleware/auth.js';


const router = express.Router();

/* router.post("/get-by-id/id", validateToken, getRegistroCaixa);
router.post("/all", validateToken, getAllRegistroCaixa);
router.post("/system", validateToken, getSystemRegistroCaixa);
router.post("/reconcile", validateToken, reconcileSystemRegistros);
router.post("/resolve-discrepancies", validateToken, resolveDiscrepancies);
router.post("/create", validateToken, createRegistroCaixa);
router.post("/create-many", validateToken, createManyRegistroCaixa);
router.put("/update/id", validateToken, updateRegistroCaixa);
router.put("/update-many", validateToken, updateManyRegistroCaixa);
router.delete("/delete/id", validateToken, deleteRegistroCaixa);
router.delete("/delete-many", validateToken, deleteManyRegistroCaixa); */

export default router;
