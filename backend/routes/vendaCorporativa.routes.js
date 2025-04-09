import express from 'express';

import { validateToken } from '../middleware/auth.js';
import { createVendaCorporativa, deleteVendaCorporativa, getAllVendaCorporativa, getVendaCorporativa, updateVendaCorporativa } from '../controller/vendaCorporativa.controller.js';

const router = express.Router();

router.post("/get-by-id/id", validateToken, getVendaCorporativa);
router.get("/all", validateToken, getAllVendaCorporativa);
router.post("/create", validateToken, createVendaCorporativa);
router.put("/update/id", validateToken, updateVendaCorporativa);
router.delete("/delete/id", validateToken, deleteVendaCorporativa);

export default router;
