import express from 'express';
//import { authMiddleware } from '../middleware/authMiddleware.js';
import { createTipoDespesa, deleteTipoDespesa, getAllTipoDespesa, getTipoDespesa, updateTipoDespesa } from '../controller/tipoDespesa.controller.js';
import { validateToken } from '../middleware/auth.js';

const router = express.Router();

router.post("/get-by-id/id", validateToken, getTipoDespesa);
router.get("/all", validateToken, getAllTipoDespesa );
router.post("/create", validateToken, createTipoDespesa);
router.put("/update/id", validateToken, updateTipoDespesa);
router.delete("/delete/id", validateToken, deleteTipoDespesa);

export default router;
