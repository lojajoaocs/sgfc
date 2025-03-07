import express from 'express';
import { createMeta, deleteMeta, getAllMeta, getMeta, updateMeta } from '../controller/meta.controller.js';
import { validateToken } from '../middleware/auth.js';

const router = express.Router();

router.post("/get-by-id/id", validateToken, getMeta);
router.get("/all", validateToken, getAllMeta);
router.post("/create", validateToken, createMeta);
router.put("/update/id", validateToken, updateMeta);
router.delete("/delete/id", validateToken, deleteMeta);

export default router;
