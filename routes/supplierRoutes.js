
import express from "express";

import { authMiddleware } from "../middleware/authMiddleware.js";
import { departmentMiddleware } from "../middleware/departmentMiddleware.js";

import {
  getSuppliers,
  addSupplier,
  updateSupplier,
  deleteSupplier,
  getSupplierById,
} from "../controllers/supplierController.js";

const router = express.Router();

router.use(authMiddleware);

// View suppliers – Admin,Procurement and Accounts
router.get(
  "/",
  departmentMiddleware("Procurement", "Accounts"),
  getSuppliers
);

// View individual supplier – Admin,Procurement and Accounts
router.get(
  "/:id",
  departmentMiddleware("Procurement", "Accounts"),
  getSupplierById
);

// Add supplier – Admin and Procurement only
router.post(
  "/",
  departmentMiddleware("Procurement"),
  addSupplier
);

// Update supplier – Admin and Procurement only
router.put(
  "/:id",
  departmentMiddleware("Procurement"),
  updateSupplier
);

// Delete supplier – Admin and Procurement only
router.delete(
  "/:id",
  departmentMiddleware("Procurement"),
  deleteSupplier
);

export default router;
