
import express from "express";

import {
  getCustomers,
  getCustomerById,
  addCustomer,
  updateCustomer,
  deleteCustomer,
} from "../controllers/customerController.js";

import { getCustomerReport } from "../controllers/customerReportController.js";

import { authMiddleware } from "../middleware/authMiddleware.js";
import { departmentMiddleware } from "../middleware/departmentMiddleware.js";
import { adminMiddleware } from "../middleware/adminMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

// Customer reports – Admin, Sales and Accounts
router.get(
  "/reports",
  departmentMiddleware("Sales", "Accounts"),
  getCustomerReport
);

// Get all customers – Admin, Sales, Accounts and Management
router.get(
  "/",
  departmentMiddleware("Sales", "Accounts", "Management"),
  getCustomers
);

// Get a single customer – Admin, Sales, Accounts and Management
router.get(
  "/:id",
  departmentMiddleware("Sales", "Accounts", "Management"),
  getCustomerById
);

// Add a customer – Admin and Sales
router.post(
  "/",
  departmentMiddleware("Sales"),
  addCustomer
);

// Update a customer – Admin and Sales
router.put(
  "/:id",
  departmentMiddleware("Sales"),
  updateCustomer
);

// Delete a customer – Admin only
router.delete(
  "/:id",
  adminMiddleware,
  deleteCustomer
);

export default router;
