import express from 'express';

import { createPontoExtra, deletePontoExtra, getAllPontoExtra, getPontoExtra, updatePontoExtra } from '../controller/pontoExtra.controller.js';
import { validateToken } from '../middleware/auth.js';

const router = express.Router();

router.post("/get-by-id/id", validateToken, getPontoExtra);
router.get("/all", validateToken, getAllPontoExtra);
router.post("/create", validateToken, createPontoExtra)
router.put("/update/id", validateToken, updatePontoExtra);
router.delete("/delete/id", validateToken, deletePontoExtra );

export default router;
