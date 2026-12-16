import mongoose from "mongoose";
import { AppError } from "../common/index.js";
import { imageUrlForFile, removeUploadedFile } from "../config/upload.js";
import Category from "../models/Category.js";
import FoodItem from "../models/FoodItem.js";

const toFoodItem = (item, category) => ({
  id: item._id.toString(),
  name: item.name,
  description: item.description,
  category: category
    ? { id: category._id.toString(), name: category.name, icon: category.icon }
    : null,
  price: item.price,
  discountPrice: item.discountPrice ?? null,
  available: item.available,
  featured: item.featured,
  imageUrl: item.imageUrl ?? "",
  createdAt: item.createdAt,
});

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildFilter({ search, category, featured, available }) {
  const filter = {};

  if (category) filter.category = category;
  if (featured !== undefined) filter.featured = featured;
  if (available !== undefined) filter.available = available;

  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: pattern }, { description: pattern }];
  }

  return filter;
}

function sortFor(sort) {
  if (sort === "price-asc") return { price: 1, name: 1 };
  if (sort === "price-desc") return { price: -1, name: 1 };
  return { featured: -1, createdAt: -1 };
}

async function listItems({ query, available }) {
  const filter = buildFilter({ ...query, available });

  const [items, total] = await Promise.all([
    FoodItem.find(filter)
      .populate("category", "name icon")
      .sort(sortFor(query.sort))
      .skip((query.page - 1) * query.limit)
      .limit(query.limit),
    FoodItem.countDocuments(filter),
  ]);

  return {
    items: items.map((item) => toFoodItem(item, item.category)),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export const listPublicItems = (query) => listItems({ query, available: true });

export const listManageItems = (query) =>
  listItems({ query, available: query.available });

export const createItem = async (data, file) => {
  const category = await Category.findById(data.category);
  if (!category) {
    if (file) removeUploadedFile(file);
    throw new AppError("Category not found", 400);
  }

  try {
    const item = await FoodItem.create({
      name: data.name,
      description: data.description ?? "",
      category: category._id,
      price: data.price,
      discountPrice: data.discountPrice ?? null,
      available: data.available ?? true,
      featured: data.featured ?? false,
      imageUrl: file ? imageUrlForFile(file) : "",
    });

    return toFoodItem(item, category);
  } catch (error) {
    if (file) removeUploadedFile(file);
    throw error;
  }
};

export const updateItem = async (id, changes, file) => {
  if (!mongoose.isValidObjectId(id)) {
    if (file) removeUploadedFile(file);
    throw new AppError("Food item not found", 404);
  }

  const item = await FoodItem.findById(id);
  if (!item) {
    if (file) removeUploadedFile(file);
    throw new AppError("Food item not found", 404);
  }

  const category = await Category.findById(changes.category ?? item.category);
  if (!category) {
    if (file) removeUploadedFile(file);
    throw new AppError("Category not found", 400);
  }

  const { removeImage, ...fields } = changes;
  const nextPrice = fields.price ?? item.price;
  const nextDiscount =
    fields.discountPrice !== undefined ? fields.discountPrice : item.discountPrice;
  if (nextDiscount !== null && nextDiscount !== undefined && nextDiscount >= nextPrice) {
    if (file) removeUploadedFile(file);
    throw new AppError("Discount price must be less than the price", 400);
  }

  const previousImage = item.imageUrl;

  Object.entries(fields).forEach(([key, value]) => {
    if (value !== undefined) item[key] = value;
  });
  if (fields.category !== undefined) item.category = category._id;

  if (file) item.imageUrl = imageUrlForFile(file);
  else if (removeImage) item.imageUrl = "";

  try {
    await item.save();
  } catch (error) {
    if (file) removeUploadedFile(file);
    throw error;
  }

  if ((file || removeImage) && previousImage) {
    removeUploadedFile(previousImage);
  }

  return toFoodItem(item, category);
};

export const deleteItem = async (id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Food item not found", 404);
  }

  const item = await FoodItem.findById(id);
  if (!item) {
    throw new AppError("Food item not found", 404);
  }

  const imageUrl = item.imageUrl;
  await item.deleteOne();
  if (imageUrl) removeUploadedFile(imageUrl);
};
