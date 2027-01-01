
import express from "express";

import {
  registerUser,
  signIn,
  logoutUser,
  getCurrentUser,
  getAllUsers,
  updateUserDepartment,
  updateUserStatus,
  updateUserAdmin,
  createUserByAdmin
} from "../controllers/userController.js";

import { authMiddleware } from "../middleware/authMiddleware.js";
import { adminMiddleware } from "../middleware/adminMiddleware.js";

const router = express.Router();

// Registration and legacy sign-in
//router.post("/registerUser", authMiddleware, registerUser);

// Admin: Create Employee

//When the admin submits the add new employee form frontend will call backend POST /api/users/admin/createUser
//The backend will create the Firebase and MongoDB user accounts and send the onboarding email.
router.post(
  "/admin/createUser",
  authMiddleware,
  adminMiddleware,
  createUserByAdmin
);

router.post("/signIn", signIn);

// Current user profile
router.get("/currentUser", authMiddleware, getCurrentUser);

// Authentication test route
router.get("/protected", authMiddleware, (req, res) => {
  res.json({
    message: "You are authenticated!",
    user: req.user,
  });
});

// Admin-only User Management routes
router.get(
  "/",
  authMiddleware,
  adminMiddleware,
  getAllUsers
);

router.patch(
  "/:id/department",
  authMiddleware,
  adminMiddleware,
  updateUserDepartment
);

router.patch(
  "/:id/status",
  authMiddleware,
  adminMiddleware,
  updateUserStatus
);

router.patch(
  "/:id/admin",
  authMiddleware,
  adminMiddleware,
  updateUserAdmin
);

// Logout
router.post("/signOut", logoutUser);

export default router;
