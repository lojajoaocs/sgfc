import express from 'express';
//import { authMiddleware } from '../middleware/authMiddleware.js';
import { createCapacidade, deleteCapacidade, getAllCapacidade, getCapacidade, updateCapacidade } from '../controller/capacidade.controller.js';
import { validateToken } from '../middleware/auth.js';

const router = express.Router();

router.post("/get-by-id/id", validateToken, getCapacidade);
router.get("/all", validateToken, getAllCapacidade);
router.post("/create", validateToken, createCapacidade)
router.put("/update/id", validateToken, updateCapacidade);
router.delete("/delete/id", validateToken, deleteCapacidade);

export default router;