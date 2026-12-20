import express from "express";
import { validate, validateQuery } from "../middlewares/index.js";
import { authenticate, authorize } from "../middlewares/auth.js";
import {
  createIngredient,
  deleteIngredient,
  listIngredients,
  updateIngredient,
} from "../controllers/ingredient.controller.js";
import {
  createIngredientSchema,
  listIngredientsQuerySchema,
  updateIngredientSchema,
} from "../validationSchema/ingredient.schema.js";

const router = express.Router();

router.use(authenticate, authorize("manager", "admin"));

router.get("/", validateQuery(listIngredientsQuerySchema), listIngredients);
router.post("/", validate(createIngredientSchema), createIngredient);
router.patch("/:id", validate(updateIngredientSchema), updateIngredient);
router.delete("/:id", deleteIngredient);

export default router;
