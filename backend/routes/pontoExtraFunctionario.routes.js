import express from 'express';
import { createPontoExtraFuncionario, deletePontoExtraFuncionario, updatePontoExtraFuncionario } from '../controller/pontoExtraFuncionario.controller.js';
import { validateToken } from '../middleware/auth.js';

const router = express.Router();

router.post("/create", validateToken, createPontoExtraFuncionario)
router.delete("/delete/id", validateToken, deletePontoExtraFuncionario);
router.put('/update/id', validateToken, updatePontoExtraFuncionario);

export default router;