import express from 'express';

import { validateToken } from '../middleware/auth.js';
import { createManyRegistroDespesaVendaCorporativa, createRegistroDespesaVendaCorporativa, deleteManyRegistroDespesaVendaCorporativa, deleteRegistroDespesaVendaCorporativa, getAllRegistroDespesaVendaCorporativa, getComprovanteVendaCorporativaUrl, getRegistroDespesaVendaCorporativa, updateManyRegistroDespesaVendaCorporativa, updateRegistroDespesaVendaCorporativa, upload } from '../controller/registroDespesaVendaCorporativa.controller.js';

const router = express.Router();

router.post("/get-by-id/id", validateToken, getRegistroDespesaVendaCorporativa);
router.get("/all", validateToken, getAllRegistroDespesaVendaCorporativa);
router.delete("/delete/id", validateToken, deleteRegistroDespesaVendaCorporativa);

// Batch operations
router.post("/create-many", validateToken, createManyRegistroDespesaVendaCorporativa);
router.put("/update-many", validateToken, updateManyRegistroDespesaVendaCorporativa);
router.delete("/delete-many", validateToken, deleteManyRegistroDespesaVendaCorporativa);

// File upload operations
router.post('/create', validateToken, upload.single('comprovante'), createRegistroDespesaVendaCorporativa);
router.put('/update/id', validateToken, upload.single('comprovante'), updateRegistroDespesaVendaCorporativa);
router.post('/comprovante/publicId',validateToken, getComprovanteVendaCorporativaUrl);

export default router;
