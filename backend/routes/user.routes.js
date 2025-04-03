import express from "express";
import { createUser, currentUserIsAdmin, deleteCurrentUser, deleteUser, getAllUsers, getAllUsersTable, getCurrentUser,
     getUserProfileId, getUserProfileMail, updateUser } from "../controller/user.controller.js";
//import { authMiddleware } from "../middleware/authMiddleware.js";
import { userAtivo, validateToken } from "../middleware/auth.js"; 

const router = express.Router();


router.get("/current/isAdmin", validateToken, userAtivo, currentUserIsAdmin)
router.post("/profile/email", validateToken, userAtivo, getUserProfileMail);
router.post("/create", validateToken, userAtivo, createUser);
router.post("/profile/id", validateToken, userAtivo, getUserProfileId);
router.get("/all", validateToken, userAtivo, getAllUsers);
router.get("/allTable", validateToken, userAtivo, getAllUsersTable);
router.get("/current", validateToken, userAtivo, getCurrentUser);
router.put("/update/id", validateToken, userAtivo, updateUser);
router.delete("/delete/id", validateToken, userAtivo, deleteUser);
router.delete("/delete/current", validateToken, userAtivo, deleteCurrentUser);

export default router;