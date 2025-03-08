import express from 'express';
//import { authMiddleware } from '../middleware/authMiddleware.js';
import { createRegistroCaixa, deleteRegistroCaixa, getAllRegistroCaixa, getRegistroCaixa, updateRegistroCaixa } from '../controller/registroCaixa.controller.js';
import { validateToken } from '../middleware/auth.js';


const router = express.Router();

router.post("/get-by-id/id", validateToken, getRegistroCaixa);
router.get("/all", validateToken, getAllRegistroCaixa);
router.post("/create", validateToken, createRegistroCaixa);
router.put("/update/id", validateToken, updateRegistroCaixa);
router.delete("/delete/id", validateToken, deleteRegistroCaixa);

export default router;
