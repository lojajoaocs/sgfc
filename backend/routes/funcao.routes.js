import express from 'express';
//import { authMiddleware } from '../middleware/authMiddleware.js';
import { createFuncao, deleteFuncao, getAllFuncao, getFuncao, updateFuncao } from '../controller/funcao.controller.js';
import { validateToken } from '../middleware/auth.js';

const router = express.Router();

router.post("/get-by-id/id", validateToken, getFuncao);
router.get("/all", validateToken, getAllFuncao);
router.post("/create", validateToken, createFuncao)
router.put("/update/id", validateToken, updateFuncao);
router.delete("/delete/id", validateToken, deleteFuncao);

export default router;
