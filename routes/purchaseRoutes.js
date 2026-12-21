import express from "express";

import {
  createPurchase,
  getPurchases,
  updatePurchaseStatus,
  getPurchaseReport,
} from "../controllers/purchaseController.js";

import { authMiddleware } from "../middleware/authMiddleware.js";
import { departmentMiddleware } from "../middleware/departmentMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

// View purchases
router.get(
  "/",
  departmentMiddleware("Procurement", "Accounts"),
  getPurchases
);

// Create purchase
router.post(
  "/",
  departmentMiddleware("Procurement"),
  createPurchase
);

// Update purchase status
router.put(
  "/:id/status",
  departmentMiddleware("Procurement"),
  updatePurchaseStatus
);

// Purchase reports
router.get(
  "/reports",
  departmentMiddleware("Procurement", "Accounts"),
  getPurchaseReport
);

export default router;
