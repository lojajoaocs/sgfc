import express from 'express';

import { createRegistroDespesa, deleteRegistroDespesa, getAllRegistroDespesa, getRegistroDespesa, updateRegistroDespesa } from '../controller/registroDespesa.controller.js';
import { validateToken } from '../middleware/auth.js';


const router = express.Router();

router.post("/get-by-id/id", validateToken, getRegistroDespesa);
router.get("/all", validateToken, getAllRegistroDespesa);
router.post("/create", validateToken, createRegistroDespesa);
router.put("/update/id", validateToken, updateRegistroDespesa);
router.delete("/delete/id", validateToken, deleteRegistroDespesa);

export default router;
