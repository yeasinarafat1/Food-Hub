import express from "express";
import { validate, validateQuery } from "../middlewares/index.js";
import { authenticate, authorize } from "../middlewares/auth.js";
import { uploadFoodImage } from "../config/upload.js";
import {
  createFoodItem,
  deleteFoodItem,
  listFoodItems,
  listManageFoodItems,
  updateFoodItem,
} from "../controllers/foodItem.controller.js";
import {
  createFoodItemSchema,
  listFoodItemsQuerySchema,
  updateFoodItemSchema,
} from "../validationSchema/foodItem.schema.js";

const router = express.Router();

router.get("/", validateQuery(listFoodItemsQuerySchema), listFoodItems);
router.get(
  "/manage",
  authenticate,
  authorize("staff", "manager", "admin"),
  validateQuery(listFoodItemsQuerySchema),
  listManageFoodItems,
);
router.post(
  "/",
  authenticate,
  authorize("manager", "admin"),
  uploadFoodImage,
  validate(createFoodItemSchema),
  createFoodItem,
);
router.patch(
  "/:id",
  authenticate,
  authorize("manager", "admin"),
  uploadFoodImage,
  validate(updateFoodItemSchema),
  updateFoodItem,
);
router.delete(
  "/:id",
  authenticate,
  authorize("manager", "admin"),
  deleteFoodItem,
);

export default router;
