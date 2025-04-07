import express from 'express';
//import { authMiddleware } from '../middleware/authMiddleware.js';
import { createLoja, deleteLoja, getAllLoja, getAllUsersLoja, getAvailableCampanhasForLoja, getLoja, getLojaByUser, getLojaCampanhaByLoja, updateLoja } from '../controller/loja.controller.js';
import { validateToken } from '../middleware/auth.js';

const router = express.Router();

router.post("/get-by-id/id", validateToken, getLoja);
router.get("/all", validateToken, getAllLoja);
router.post("/all-user-loja/loja", validateToken, getAllUsersLoja);
router.post("/create", validateToken,createLoja);
router.post("/get-by-user/user", validateToken,getLojaByUser);
router.put("/update/id", validateToken, updateLoja);
router.delete("/delete/id", validateToken, deleteLoja);
router.post('/campanha/by-loja', getLojaCampanhaByLoja);
router.post('/campanha/available-for-loja', getAvailableCampanhasForLoja);

export default router;
