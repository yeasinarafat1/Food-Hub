import express from "express";
import { validate, validateQuery } from "../middlewares/index.js";
import { authenticate, authorize } from "../middlewares/auth.js";
import {
  adjustStock,
  createStock,
  deleteStock,
  listLowStockAlerts,
  listStocks,
  updateStock,
} from "../controllers/stock.controller.js";
import {
  adjustStockSchema,
  createStockSchema,
  listStocksQuerySchema,
  updateStockSchema,
} from "../validationSchema/stock.schema.js";

const router = express.Router();

router.get(
  "/alerts",
  authenticate,
  authorize("staff", "manager", "admin"),
  listLowStockAlerts,
);

router.use(authenticate, authorize("manager", "admin"));

router.get("/", validateQuery(listStocksQuerySchema), listStocks);
router.post("/", validate(createStockSchema), createStock);
router.patch("/:id", validate(updateStockSchema), updateStock);
router.patch("/:id/adjust", validate(adjustStockSchema), adjustStock);
router.delete("/:id", deleteStock);

export default router;
