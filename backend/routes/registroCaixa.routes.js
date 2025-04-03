import express from 'express';
//import { authMiddleware } from '../middleware/authMiddleware.js';
import { createManyRegistroCaixa, createRegistroCaixa, deleteManyRegistroCaixa, deleteRegistroCaixa, getAllRegistroCaixa, getRegistroCaixa, updateManyRegistroCaixa, updateRegistroCaixa } from '../controller/registroCaixa.controller.js';
import { validateToken } from '../middleware/auth.js';


const router = express.Router();

router.post("/get-by-id/id", validateToken, getRegistroCaixa);
router.get("/all", validateToken, getAllRegistroCaixa);
router.post("/create", validateToken, createRegistroCaixa);
router.post("/create-many", validateToken, createManyRegistroCaixa);
router.put("/update/id", validateToken, updateRegistroCaixa);
router.put("/update-many", validateToken, updateManyRegistroCaixa);
router.delete("/delete/id", validateToken, deleteRegistroCaixa);
router.delete("/delete-many", validateToken, deleteManyRegistroCaixa);

export default router;
