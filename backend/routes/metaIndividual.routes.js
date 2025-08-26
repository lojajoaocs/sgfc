import express from 'express';
import { createMetaIndividual, deleteMetaIndividual, getAllMetaIndividual, getAllMetaIndividualByUser, getMetaIndividual,  updateMetaIndividual, updateMetaIndividualWithParentUpdate, getAvailableRevenueForMeta } from '../controller/metaIndividual.controller.js';
import { validateToken } from '../middleware/auth.js';
import { exportLojasToPDF, exportMetasIndividuaisToExcel, exportMetasIndividuaisToPDF } from '../controller/export.controller.js';

const router = express.Router();

router.post("/get-by-id/id", validateToken, getMetaIndividual);
router.get("/all", validateToken, getAllMetaIndividual);
router.post("/all-individual-metas/id", validateToken, getAllMetaIndividualByUser);
//router.post("/available-users/id", validateToken, getMetaIndividualAvailableUser);
router.post("/create", validateToken, createMetaIndividual);
router.put("/update/id", validateToken, updateMetaIndividual);
router.delete("/delete/id", validateToken, deleteMetaIndividual);
router.put("/update-with-parent/id", validateToken, updateMetaIndividualWithParentUpdate);
router.get("/available-revenue", validateToken, getAvailableRevenueForMeta);

//relatorios
router.get("/export/excel", validateToken, exportMetasIndividuaisToExcel);
router.get("/export/pdf", validateToken, exportMetasIndividuaisToPDF);
router.post("/export/excel", validateToken, exportMetasIndividuaisToExcel);
router.post("/export/pdf", validateToken, exportMetasIndividuaisToPDF);

export default router;
