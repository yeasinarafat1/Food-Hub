import express from "express";
import { validateQuery } from "../middlewares/index.js";
import { authenticate, authorize } from "../middlewares/auth.js";
import { getCustomer, listCustomers } from "../controllers/customer.controller.js";
import { listCustomersQuerySchema } from "../validationSchema/customer.schema.js";

const router = express.Router();

router.use(authenticate, authorize("staff", "manager", "admin"));

router.get("/", validateQuery(listCustomersQuerySchema), listCustomers);
router.get("/:id", getCustomer);

export default router;
