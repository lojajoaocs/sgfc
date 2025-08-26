import express from 'express';
import { 
    getMetaIndividualVendas,
    getAllVendasIndividuais, 
    createMetaIndividualVenda, 
    updateMetaIndividualVenda, 
    deleteMetaIndividualVenda 
} from '../controller/metaIndividualVenda.controller.js';
import { validateToken } from '../middleware/auth.js';

const router = express.Router();

router.get("/all", validateToken, getAllVendasIndividuais);
router.get("/:metaIndividualId/vendas", validateToken, getMetaIndividualVendas);
router.post("/create", validateToken, createMetaIndividualVenda);
router.put("/vendas/:vendaId", validateToken, updateMetaIndividualVenda);
router.delete("/vendas/:vendaId", validateToken, deleteMetaIndividualVenda);

export default router;
