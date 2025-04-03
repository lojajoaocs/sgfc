import express from 'express';

import { validateToken } from '../middleware/auth.js';
import { createLojaCampanha, deleteLojaCampanha, updateLojaCampanha } from '../controller/lojaCampanha.controller.js';

const router = express.Router();

router.post("/create", validateToken, createLojaCampanha)
router.delete("/delete/id", validateToken, deleteLojaCampanha);
router.put('/update/id', validateToken, updateLojaCampanha);

export default router;