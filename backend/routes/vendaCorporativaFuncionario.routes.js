import express from 'express';

import { validateToken } from '../middleware/auth.js';
import { createVendaCorporativaFuncionario, deleteVendaCorporativaFuncionario, updateVendaCorporativaFuncionario } from '../controller/vendaCorporativaFuncionario.controller.js';

const router = express.Router();

router.post("/create", validateToken, createVendaCorporativaFuncionario)
router.delete("/delete/id", validateToken, deleteVendaCorporativaFuncionario);
router.put('/update/id', validateToken, updateVendaCorporativaFuncionario);

export default router;