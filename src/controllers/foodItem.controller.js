import { removeUploadedFile } from "../config/upload.js";
import {
  createItem,
  deleteItem as deleteItemService,
  listManageItems,
  listPublicItems,
  updateItem,
} from "../services/foodItem.service.js";

const toBoolean = (value) => (value === undefined ? undefined : value === "true");

export const listFoodItems = async (req, res) => {
  const query = req.validatedQuery;
  const result = await listPublicItems({
    ...query,
    featured: toBoolean(query.featured),
    available: true,
  });

  res.status(200).json({
    success: true,
    data: result,
  });
};

export const listManageFoodItems = async (req, res) => {
  const query = req.validatedQuery;
  const result = await listManageItems({
    ...query,
    featured: toBoolean(query.featured),
    available: toBoolean(query.available),
  });

  res.status(200).json({
    success: true,
    data: result,
  });
};

export const createFoodItem = async (req, res) => {
  try {
    const item = await createItem(req.body, req.file);

    res.status(201).json({
      success: true,
      message: "Food item created successfully",
      data: { item },
    });
  } catch (error) {
    if (req.file) removeUploadedFile(req.file);
    throw error;
  }
};

export const updateFoodItem = async (req, res) => {
  try {
    const item = await updateItem(req.params.id, req.body, req.file);

    res.status(200).json({
      success: true,
      message: "Food item updated successfully",
      data: { item },
    });
  } catch (error) {
    if (req.file) removeUploadedFile(req.file);
    throw error;
  }
};

export const deleteFoodItem = async (req, res) => {
  await deleteItemService(req.params.id);

  res.status(200).json({
    success: true,
    message: "Food item deleted successfully",
  });
};
