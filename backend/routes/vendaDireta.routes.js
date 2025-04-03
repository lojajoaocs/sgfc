import express from 'express';

import { createVendaDireta, deleteVendaDireta, getAllVendaDireta, getVendaDireta, updateVendaDireta } from '../controller/vendaDireta.controller.js';
import { validateToken } from '../middleware/auth.js';

const router = express.Router();

router.post("/get-by-id/id", validateToken,getVendaDireta);
router.get("/all", validateToken, getAllVendaDireta);
router.post("/create", validateToken, createVendaDireta)
router.put("/update/id", validateToken, updateVendaDireta);
router.delete("/delete/id", validateToken, deleteVendaDireta);

export default router;
