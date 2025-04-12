import express from 'express';
import { validateToken } from '../middleware/auth.js';
import {
  createManyRegistroDespesaPontoExtra,
  createRegistroDespesaPontoExtra,
  deleteManyRegistroDespesaPontoExtra,
  deleteRegistroDespesaPontoExtra,
  getAllRegistroDespesaPontoExtra,
  getComprovantePontoExtraUrl,
  getRegistroDespesaPontoExtrabyId,
  getRegistroDespesaPontoExtraByLoja,
  updateManyRegistroDespesaPontoExtra,
  updateRegistroDespesaPontoExtra,
  upload
} from '../controller/registroDespesaPontoExtra.controller.js';

const router = express.Router();

router.post("/get-by-id/id", validateToken, getRegistroDespesaPontoExtrabyId);
router.get("/all", validateToken, getAllRegistroDespesaPontoExtra);
router.delete("/delete/id", validateToken, deleteRegistroDespesaPontoExtra);

// Batch operations
router.post("/create-many", validateToken, createManyRegistroDespesaPontoExtra);
router.put("/update-many", validateToken, updateManyRegistroDespesaPontoExtra);
router.delete("/delete-many", validateToken, deleteManyRegistroDespesaPontoExtra);

// File upload operations
router.post('/create', validateToken, upload.single('comprovante'), createRegistroDespesaPontoExtra);
router.put('/update/id', validateToken, upload.single('comprovante'), updateRegistroDespesaPontoExtra);
router.post('/comprovante/publicId', validateToken, getComprovantePontoExtraUrl);

export default router;
