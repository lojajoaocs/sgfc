import express from 'express';
import { createMetaIndividual, deleteMetaIndividual, getAllMetaIndividual, getAllMetaIndividualByUser, getMetaIndividual,  updateMetaIndividual } from '../controller/metaIndividual.controller.js';
import { validateToken } from '../middleware/auth.js';

const router = express.Router();

router.post("/get-by-id/id", validateToken, getMetaIndividual);
router.get("/all", validateToken, getAllMetaIndividual);
router.post("/all-individual-metas/id", validateToken, getAllMetaIndividualByUser);
//router.post("/available-users/id", validateToken, getMetaIndividualAvailableUser);
router.post("/create", validateToken, createMetaIndividual);
router.put("/update/id", validateToken, updateMetaIndividual);
router.delete("/delete/id", validateToken, deleteMetaIndividual);

export default router;
