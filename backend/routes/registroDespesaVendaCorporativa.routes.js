import express from 'express';
import { 
  createRegistroDespesa, 
  updateRegistroDespesa, 
  deleteRegistroDespesa,
  getComprovanteUrl,
  upload,
  createManyRegistroDespesa,
  updateManyRegistroDespesa,
  deleteManyRegistroDespesa,
  getRegistroDespesa,
  getAllRegistroDespesa
} from '../controller/registroDespesa.controller.js';
import { validateToken } from '../middleware/auth.js';

const router = express.Router();

// Basic CRUD operations
/* router.post("/get-by-id/id", validateToken, getRegistroDespesa);
router.get("/all", validateToken, getAllRegistroDespesa);
router.delete("/delete/id", validateToken, deleteRegistroDespesa);

// Batch operations
router.post("/create-many", validateToken, createManyRegistroDespesa);
router.put("/update-many", validateToken, updateManyRegistroDespesa);
router.delete("/delete-many", validateToken, deleteManyRegistroDespesa);

// File upload operations
router.post('/create', validateToken, upload.single('comprovante'), createRegistroDespesa);
router.put('/update/id', validateToken, upload.single('comprovante'), updateRegistroDespesa);
router.post('/comprovante/publicId',validateToken, getComprovanteUrl); */

export default router;
