import express from "express";
import { validate, validateQuery } from "../middlewares/index.js";
import { authenticate, authorize } from "../middlewares/auth.js";
import {
  createExpense,
  deleteExpense,
  listExpenses,
  updateExpense,
} from "../controllers/expense.controller.js";
import {
  createExpenseSchema,
  listExpensesQuerySchema,
  updateExpenseSchema,
} from "../validationSchema/expense.schema.js";

const router = express.Router();

router.use(authenticate, authorize("manager", "admin"));

router.get("/", validateQuery(listExpensesQuerySchema), listExpenses);
router.post("/", validate(createExpenseSchema), createExpense);
router.patch("/:id", validate(updateExpenseSchema), updateExpense);
router.delete("/:id", deleteExpense);

export default router;
