import express from 'express';
//import { authMiddleware } from '../middleware/authMiddleware.js';
import { createTipoCapacidade, deleteTipoCapacidade, getAllTipoCapacidade, getTipoCapacidade, updateTipoCapacidade } from '../controller/tipoCapacidade.controller.js';
import { validateToken } from '../middleware/auth.js';


const router = express.Router();

router.post("/get-by-id/id", validateToken, getTipoCapacidade );
router.get("/all", validateToken, getAllTipoCapacidade);
router.post("/create", validateToken, createTipoCapacidade);
router.put("/update/id", validateToken, updateTipoCapacidade);
router.delete("/delete/id", validateToken, deleteTipoCapacidade);

export default router;
