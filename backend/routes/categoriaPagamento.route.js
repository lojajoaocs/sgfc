import express from 'express';
//import { authMiddleware } from '../middleware/authMiddleware.js';
import { createCategoriaPagamento, deleteCategoriaPagamento, getAllCategoriaPagamento, getCategoriaPagamento, updateCategoriaPagamento } from '../controller/categoriaPagamento.controller.js';
import { validateToken } from '../middleware/auth.js';


const router = express.Router();

router.post("/get-by-id/id", validateToken, getCategoriaPagamento);
router.get("/all", validateToken, getAllCategoriaPagamento);
router.post("/create", validateToken, createCategoriaPagamento)
router.put("/update/id", validateToken, updateCategoriaPagamento);
router.delete("/delete/id", validateToken, deleteCategoriaPagamento);

export default router;
