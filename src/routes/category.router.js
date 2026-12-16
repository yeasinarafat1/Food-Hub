import express from "express";
import { validate, validateQuery } from "../middlewares/index.js";
import { authenticate, authorize } from "../middlewares/auth.js";
import {
  createCategory,
  deleteCategory,
  listCategories,
  listManageCategories,
  updateCategory,
} from "../controllers/category.controller.js";
import {
  createCategorySchema,
  listCategoriesQuerySchema,
  updateCategorySchema,
} from "../validationSchema/category.schema.js";

const router = express.Router();

router.get("/", validateQuery(listCategoriesQuerySchema), listCategories);
router.get(
  "/manage",
  authenticate,
  authorize("staff", "manager", "admin"),
  validateQuery(listCategoriesQuerySchema),
  listManageCategories,
);
router.post(
  "/",
  authenticate,
  authorize("manager", "admin"),
  validate(createCategorySchema),
  createCategory,
);
router.patch(
  "/:id",
  authenticate,
  authorize("manager", "admin"),
  validate(updateCategorySchema),
  updateCategory,
);
router.delete(
  "/:id",
  authenticate,
  authorize("manager", "admin"),
  deleteCategory,
);

export default router;
