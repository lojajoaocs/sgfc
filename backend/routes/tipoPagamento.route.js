import express from 'express';
//import { authMiddleware } from '../middleware/authMiddleware.js';
import { createTipoPagamento, deleteTipoPagamento, getAllTipoPagamento, getTipoPagamento, updateTipoPagamento } from '../controller/tipoPagamento.controller.js';
import { validateToken } from '../middleware/auth.js';

const router = express.Router();

router.get("/get-by-id/id", validateToken, getTipoPagamento);
router.get("/all", validateToken, getAllTipoPagamento);
router.post("/create", validateToken, createTipoPagamento);
router.put("/update/id", validateToken, updateTipoPagamento);
router.delete("/delete/id", validateToken, deleteTipoPagamento);

export default router;
