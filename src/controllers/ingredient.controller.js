import {
  createIngredient as createIngredientService,
  deleteIngredient as deleteIngredientService,
  listIngredients as listIngredientsService,
  updateIngredient as updateIngredientService,
} from "../services/ingredient.service.js";

export const listIngredients = async (req, res) => {
  const result = await listIngredientsService(req.validatedQuery);

  res.status(200).json({
    success: true,
    data: result,
  });
};

export const createIngredient = async (req, res) => {
  const ingredient = await createIngredientService(req.body);

  res.status(201).json({
    success: true,
    message: "Ingredient created successfully",
    data: { ingredient },
  });
};

export const updateIngredient = async (req, res) => {
  const ingredient = await updateIngredientService(req.params.id, req.body);

  res.status(200).json({
    success: true,
    message: "Ingredient updated successfully",
    data: { ingredient },
  });
};

export const deleteIngredient = async (req, res) => {
  const result = await deleteIngredientService(req.params.id);

  res.status(200).json({
    success: true,
    message: "Ingredient deleted successfully",
    data: result,
  });
};
