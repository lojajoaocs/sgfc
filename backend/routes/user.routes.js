import express from "express";
import {
     createUser, currentUserIsAdmin, deleteCurrentUser, deleteProfileImage, deleteUser, getAllUsers, getAllUsersTable, getCurrentUser,
     getProfileImageUrl,
     getUserProfileId, getUserProfileMail, updateUser,
     updateUserPassword,
     upload,
     uploadProfileImage
} from "../controller/user.controller.js";
//import { authMiddleware } from "../middleware/authMiddleware.js";
import { userAtivo, validateToken } from "../middleware/auth.js";
import { exportUsuariosToExcel,exportUsuariosToPDF } from "../controller/export.controller.js";

const router = express.Router();

router.get("/current/isAdmin", validateToken, userAtivo, currentUserIsAdmin)
router.post("/profile/email", validateToken, userAtivo, getUserProfileMail);
router.post("/profile/id", validateToken, userAtivo, getUserProfileId);
router.get("/all", validateToken, userAtivo, getAllUsers);
router.get("/allTable", validateToken, userAtivo, getAllUsersTable);
router.get("/current", validateToken, userAtivo, getCurrentUser);
router.delete("/delete/id", validateToken, userAtivo, deleteUser);
router.delete("/delete/current", validateToken, userAtivo, deleteCurrentUser);
router.post("/profile-image/publicId", validateToken, userAtivo, getProfileImageUrl);

router.post("/create", validateToken, userAtivo, upload.single('profile_img'), createUser);
router.put("/update/id", validateToken, userAtivo, upload.single('profile_img'), updateUser);
router.put("/update/password/id", validateToken, userAtivo,  updateUserPassword);

router.post("/upload-profile-image", validateToken, userAtivo, upload.single('profile_img'), uploadProfileImage);
router.delete("/delete-profile-image", validateToken, userAtivo, deleteProfileImage);

//relatótios
router.get("/export/excel", validateToken, userAtivo, exportUsuariosToExcel)
router.get("/export/pdf", validateToken, userAtivo, exportUsuariosToPDF)
router.post("/export/excel", validateToken, userAtivo, exportUsuariosToExcel)
router.post("/export/pdf", validateToken, userAtivo, exportUsuariosToPDF)

export default router;