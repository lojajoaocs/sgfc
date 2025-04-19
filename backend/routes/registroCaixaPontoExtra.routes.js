import express from 'express';
import { validateToken } from '../middleware/auth.js';
import { createManyRegistroCaixaPontoExtra, createRegistroCaixaPontoExtra, deleteManyRegistroCaixaPontoExtra, deleteRegistroCaixaPontoExtra, getAllRegistroCaixaPontoExtra, getRegistroCaixaPontoExtra, getSystemRegistroCaixaPontoExtra, reconcileSystemRegistros, resolveDiscrepancies, updateManyRegistroCaixaPontoExtra, updateRegistroCaixaPontoExtra } from '../controller/registroCaixaPontoExtra.controller.js';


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

export default router;
