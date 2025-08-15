import express from 'express';
import {
    createLoja,
    deleteLoja,
    getAllLoja,
    getAllUsersLoja,
    getAvailableCampanhasForLoja,
    getLoja,
    getLojaByUser,
    getLojaCampanhaByLoja,
    updateLoja
} from '../controller/loja.controller.js';
import { validateToken } from '../middleware/auth.js';
import { getStoreEmployees, getStorePaymentMethods, getStorePerformance } from '../controller/lojaPerformanceController.js';

const router = express.Router();

router.use(validateToken);

router.post("/get-by-id/id", getLoja);
router.get("/all", getAllLoja);
router.post("/all-user-loja/loja", getAllUsersLoja);
router.post("/create", createLoja);
router.post("/get-by-user/user", getLojaByUser);
router.put("/update/id", updateLoja);
router.delete("/delete/id", deleteLoja);
router.post('/campanha/by-loja', getLojaCampanhaByLoja);
router.post('/campanha/available-for-loja', getAvailableCampanhasForLoja);

// Store performance routes
/* router.post('/performance/id', getDetailedStorePerformanceAdmin);
router.post('/performance/employees/id', getStoreEmployees);
router.post('/performance/payment-methods/id', getStorePaymentMethods); */

export default router;
