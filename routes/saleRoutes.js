
import express from "express";

import {
  getSales,
  createSale,
  getSalesReport,
} from "../controllers/saleController.js";

import { authMiddleware } from "../middleware/authMiddleware.js";
import { departmentMiddleware } from "../middleware/departmentMiddleware.js";

const router = express.Router();

// Every Sales API request requires authentication
router.use(authMiddleware);

// View Sales: Admin, Sales, Accounts, Management
router.get(
  "/",
  departmentMiddleware("Sales", "Accounts", "Management"),
  getSales
);

// View Sales Reports: Admin, Sales, Accounts, Management
router.get(
  "/reports",
  departmentMiddleware("Sales", "Accounts", "Management"),
  getSalesReport
);

// Create Sale: Admin and Sales only
router.post(
  "/",
  departmentMiddleware("Sales"),
  createSale
);

export default router;
