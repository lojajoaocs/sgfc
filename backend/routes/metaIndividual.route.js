import express from 'express';
import { createMetaIndividual, deleteMetaIndividual, getAllMetaIndividual, getMetaIndividual, updateMetaIndividual } from '../controller/metaIndividual.controller.js';
import { validateToken } from '../middleware/auth.js';


const router = express.Router();

router.post("/get-by-id/id", validateToken, getMetaIndividual);
router.get("/all", validateToken, getAllMetaIndividual);
router.post("/create", validateToken, createMetaIndividual);
router.put("/update/id", validateToken, updateMetaIndividual);
router.delete("/delete/id", validateToken, deleteMetaIndividual);

export default router;
