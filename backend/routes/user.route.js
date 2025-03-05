import express from "express";
import { deleteCurrentUser, deleteUser, getAllUsers, getAllUsersTable, getCurrentUser,
     getUserProfileId, getUserProfileMail, removeCapacidade, updateUser } from "../controller/user.controller.js";
//import { authMiddleware } from "../middleware/authMiddleware.js";
import { validateToken } from "../middleware/auth.js"; 

const router = express.Router();


router.get("/profile/:email");
router.post("/profile/email", validateToken, getUserProfileMail);
router.post("/profile/id", validateToken, getUserProfileId);
router.get("/all", validateToken, getAllUsers);
router.get("/allTable", validateToken, getAllUsersTable);
router.get("/current", validateToken, getCurrentUser);
//router.post("/create", validateToken, createUser)
router.put("/update/:id", validateToken, updateUser);
router.delete("/delete/user-id", validateToken, deleteUser);
router.delete("/delete/current", validateToken, deleteCurrentUser);
//router.put("/remove-capacidade/:id", validateToken, removeCapacidade);

export default router;