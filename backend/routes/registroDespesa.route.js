import express from 'express';

import { createManyRegistroDespesa, 
        createRegistroDespesa, 
        deleteManyRegistroDespesa, 
        deleteRegistroDespesa, 
        getAllRegistroDespesa, 
        getRegistroDespesa, 
        updateManyRegistroDespesa, 
        updateRegistroDespesa } from '../controller/registroDespesa.controller.js';
import { validateToken } from '../middleware/auth.js';

const router = express.Router();

router.post("/get-by-id/id", validateToken, getRegistroDespesa);
router.get("/all", validateToken, getAllRegistroDespesa);
router.post("/create", validateToken, createRegistroDespesa);
router.post("/create-many", validateToken, createManyRegistroDespesa);
router.put("/update/id", validateToken, updateRegistroDespesa);
router.put("/update-many", validateToken, updateManyRegistroDespesa);
router.delete("/delete/id", validateToken, deleteRegistroDespesa);
router.delete("/delete-many", validateToken, deleteManyRegistroDespesa);

export default router;
