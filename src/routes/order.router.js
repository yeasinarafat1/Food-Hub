import express from "express";
import { validate, validateQuery } from "../middlewares/index.js";
import { authenticate, authorize, optionalAuthenticate } from "../middlewares/auth.js";
import {
  createOrder,
  getOrderStats,
  listMyOrders,
  listOrders,
  markOrderPaid,
  quoteOrder,
  updateOrderStatus,
} from "../controllers/order.controller.js";
import {
  createOrderSchema,
  listOrdersQuerySchema,
  orderStatsQuerySchema,
  quoteOrderSchema,
  updateOrderStatusSchema,
  updatePaymentStatusSchema,
} from "../validationSchema/order.schema.js";

const router = express.Router();

router.post("/quote", validate(quoteOrderSchema), quoteOrder);
router.post(
  "/",
  optionalAuthenticate,
  validate(createOrderSchema),
  createOrder,
);
router.get("/mine", authenticate, listMyOrders);
router.get(
  "/stats",
  authenticate,
  authorize("staff", "manager", "admin"),
  validateQuery(orderStatsQuerySchema),
  getOrderStats,
);
router.get(
  "/",
  authenticate,
  authorize("staff", "manager", "admin"),
  validateQuery(listOrdersQuerySchema),
  listOrders,
);
router.patch(
  "/:id/status",
  authenticate,
  authorize("staff", "manager", "admin"),
  validate(updateOrderStatusSchema),
  updateOrderStatus,
);
router.patch(
  "/:id/payment",
  authenticate,
  authorize("staff", "manager", "admin"),
  validate(updatePaymentStatusSchema),
  markOrderPaid,
);

export default router;
