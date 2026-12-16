import mongoose from "mongoose";
import { AppError } from "../common/index.js";
import Category from "../models/Category.js";
import FoodItem from "../models/FoodItem.js";

const toCategory = (category, itemCount = 0) => ({
  id: category._id.toString(),
  name: category.name,
  description: category.description,
  icon: category.icon,
  isActive: category.isActive,
  sortOrder: category.sortOrder,
  itemCount,
});

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function itemCountsFor(categoryIds) {
  if (categoryIds.length === 0) return new Map();

  const rows = await FoodItem.aggregate([
    { $match: { category: { $in: categoryIds } } },
    { $group: { _id: "$category", count: { $sum: 1 } } },
  ]);

  return new Map(rows.map((row) => [row._id.toString(), row.count]));
}

async function listCategories({ page, limit, search, activeOnly, isActive }) {
  const filter = {};

  if (activeOnly) filter.isActive = true;
  else if (isActive !== undefined) filter.isActive = isActive;

  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: pattern }, { description: pattern }];
  }

  const [categories, total] = await Promise.all([
    Category.find(filter)
      .sort({ sortOrder: 1, name: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Category.countDocuments(filter),
  ]);

  const counts = await itemCountsFor(categories.map((category) => category._id));

  return {
    categories: categories.map((category) =>
      toCategory(category, counts.get(category._id.toString()) ?? 0),
    ),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export const listActiveCategories = (query) =>
  listCategories({ ...query, isActive: undefined, activeOnly: true });

export const listAllCategories = (query) =>
  listCategories({ ...query, activeOnly: false });

export const createCategory = async (data) => {
  try {
    const category = await Category.create(data);
    return toCategory(category, 0);
  } catch (error) {
    if (error?.code === 11000) {
      throw new AppError("A category with this name already exists", 409);
    }
    throw error;
  }
};

export const updateCategory = async (id, changes) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Category not found", 404);
  }

  let category;
  try {
    category = await Category.findByIdAndUpdate(
      id,
      { $set: changes },
      { returnDocument: "after", runValidators: true },
    );
  } catch (error) {
    if (error?.code === 11000) {
      throw new AppError("A category with this name already exists", 409);
    }
    throw error;
  }

  if (!category) {
    throw new AppError("Category not found", 404);
  }

  const itemCount = await FoodItem.countDocuments({ category: category._id });
  return toCategory(category, itemCount);
};

export const deleteCategory = async (id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Category not found", 404);
  }

  const category = await Category.findById(id);
  if (!category) {
    throw new AppError("Category not found", 404);
  }

  const itemCount = await FoodItem.countDocuments({ category: category._id });
  if (itemCount > 0) {
    throw new AppError("Cannot delete a category that still has menu items", 400);
  }

  await category.deleteOne();
};
