import express from 'express';
import { createVendaDiretaFuncionario, deleteVendaDiretaFuncionario, updateVendaDiretaFuncionario } from '../controller/vendaDiretaFuncionario.controller.js';
import { validateToken } from '../middleware/auth.js';

const router = express.Router();

router.post("/create", validateToken, createVendaDiretaFuncionario)
router.delete("/delete/id", validateToken, deleteVendaDiretaFuncionario);
router.put('/update/id', validateToken, updateVendaDiretaFuncionario);

export default router;