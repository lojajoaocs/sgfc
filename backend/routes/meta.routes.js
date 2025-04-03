import express from 'express';
import { createMeta, deleteMeta, getAllMeta, getAllMetaActive, getMeta, getMetaIndividualAvailableUser, updateMeta } from '../controller/meta.controller.js';
import { validateToken } from '../middleware/auth.js';

const router = express.Router();

router.post("/get-by-id/id", validateToken, getMeta);
router.get("/all", validateToken, getAllMeta);
router.get("/all/active", validateToken, getAllMetaActive);
router.post("/all-user-available/id", validateToken, getMetaIndividualAvailableUser);
router.post("/create", validateToken, createMeta);
router.put("/update/id", validateToken, updateMeta);
router.delete("/delete/id", validateToken, deleteMeta);

export default router;
