import express from "express";
import { validate, validateQuery } from "../middlewares/index.js";
import { authenticate, authorize } from "../middlewares/auth.js";
import {
  createTable,
  listTables,
  updateTableStatus,
} from "../controllers/table.controller.js";
import {
  createTableSchema,
  listTablesQuerySchema,
  updateTableStatusSchema,
} from "../validationSchema/table.schema.js";

const router = express.Router();

router.get(
  "/",
  authenticate,
  authorize("staff", "manager", "admin"),
  validateQuery(listTablesQuerySchema),
  listTables,
);
router.post(
  "/",
  authenticate,
  authorize("manager", "admin"),
  validate(createTableSchema),
  createTable,
);
router.patch(
  "/:id",
  authenticate,
  authorize("staff", "manager", "admin"),
  validate(updateTableStatusSchema),
  updateTableStatus,
);

export default router;
