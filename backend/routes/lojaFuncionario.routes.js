import express from 'express';
import { createLojaFuncionario, deleteLojaFuncionario, updateLojaFuncionario } from '../controller/lojaFuncionario.controller.js';
import { validateToken } from '../middleware/auth.js';

const router = express.Router();

router.post("/create", validateToken, createLojaFuncionario)
router.delete("/delete/id", validateToken, deleteLojaFuncionario);
router.put('/update/id', validateToken, updateLojaFuncionario);

export default router;