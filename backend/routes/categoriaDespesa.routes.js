import express from 'express';
//import { authMiddleware } from '../middleware/authMiddleware.js';
import { createCategoriaDespesa, deleteCategoriaDespesa, getAllCategoriaDespesa, getCategoriaDespesa, updateCategoriaDespesa } from '../controller/categoriaDespesa.controller.js';
import { validateToken } from '../middleware/auth.js';

const router = express.Router();

router.post("/get-by-id/id", validateToken, getCategoriaDespesa);
router.get("/all", validateToken, getAllCategoriaDespesa);
router.post("/create", validateToken, createCategoriaDespesa)
router.put("/update/id", validateToken, updateCategoriaDespesa);
router.delete("/delete/id", validateToken, deleteCategoriaDespesa);

export default router;
