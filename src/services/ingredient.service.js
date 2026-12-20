import mongoose from "mongoose";
import { AppError } from "../common/index.js";
import Ingredient from "../models/Ingredient.js";
import Stock from "../models/Stock.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toIngredient(doc, stockedIds = new Set()) {
  const id = doc._id.toString();
  return {
    id,
    name: doc.name,
    unit: doc.unit,
    isActive: doc.isActive,
    hasStock: stockedIds.has(id),
    createdAt: doc.createdAt,
  };
}

export const listIngredients = async (query) => {
  const filter = {};
  if (query.isActive === "true") filter.isActive = true;
  if (query.isActive === "false") filter.isActive = false;
  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [{ name: pattern }, { unit: pattern }];
  }

  const stockedObjectIds = await Stock.distinct("ingredient");
  const stockedIds = new Set(stockedObjectIds.map((id) => id.toString()));

  if (query.unstocked === "true" && stockedObjectIds.length > 0) {
    filter._id = { $nin: stockedObjectIds };
  } else if (query.unstocked === "false") {
    filter._id = { $in: stockedObjectIds };
  }

  const { page, limit } = query;
  const [items, total] = await Promise.all([
    Ingredient.find(filter)
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Ingredient.countDocuments(filter),
  ]);

  return {
    ingredients: items.map((item) => toIngredient(item, stockedIds)),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const createIngredient = async (data) => {
  const existing = await Ingredient.findOne({
    name: new RegExp(`^${escapeRegex(data.name)}$`, "i"),
  });
  if (existing) {
    throw new AppError("An ingredient with this name already exists", 409);
  }

  try {
    const created = await Ingredient.create({
      name: data.name,
      unit: data.unit,
      isActive: data.isActive ?? true,
    });
    return toIngredient(created);
  } catch (error) {
    if (error?.code === 11000) {
      throw new AppError("An ingredient with this name already exists", 409);
    }
    throw error;
  }
};

export const updateIngredient = async (id, data) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Ingredient not found", 404);
  }

  const ingredient = await Ingredient.findById(id);
  if (!ingredient) {
    throw new AppError("Ingredient not found", 404);
  }

  if (data.name !== undefined) {
    const duplicate = await Ingredient.findOne({
      _id: { $ne: ingredient._id },
      name: new RegExp(`^${escapeRegex(data.name)}$`, "i"),
    });
    if (duplicate) {
      throw new AppError("An ingredient with this name already exists", 409);
    }
    ingredient.name = data.name;
  }
  if (data.unit !== undefined) ingredient.unit = data.unit;
  if (data.isActive !== undefined) ingredient.isActive = data.isActive;

  await ingredient.save();
  const hasStock = Boolean(await Stock.exists({ ingredient: ingredient._id }));
  return toIngredient(ingredient, hasStock ? new Set([ingredient._id.toString()]) : new Set());
};

export const deleteIngredient = async (id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Ingredient not found", 404);
  }

  const hasStock = await Stock.exists({ ingredient: id });
  if (hasStock) {
    throw new AppError("Cannot delete an ingredient that has an active stock record", 409);
  }

  const deleted = await Ingredient.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError("Ingredient not found", 404);
  }

  return { id: deleted._id.toString() };
};
