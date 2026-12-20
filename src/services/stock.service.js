import mongoose from "mongoose";
import { AppError } from "../common/index.js";
import Ingredient from "../models/Ingredient.js";
import Stock from "../models/Stock.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function roundQuantity(value) {
  return Math.round(value * 100) / 100;
}

export function deriveStockStatus(quantity, lowStockThreshold) {
  if (quantity <= 0) return "out";
  if (quantity <= lowStockThreshold) return "low";
  return "ok";
}

function toStockItem(doc) {
  const ing = doc.ingredient && typeof doc.ingredient === "object" ? doc.ingredient : null;
  const updater =
    doc.updatedBy && typeof doc.updatedBy === "object" && doc.updatedBy._id
      ? {
          id: doc.updatedBy._id.toString(),
          name: `${doc.updatedBy.first_name ?? ""} ${doc.updatedBy.last_name ?? ""}`.trim(),
        }
      : null;

  return {
    id: doc._id.toString(),
    ingredient: ing
      ? {
          id: ing._id.toString(),
          name: ing.name,
          unit: ing.unit,
          isActive: ing.isActive,
        }
      : null,
    quantity: doc.quantity,
    lowStockThreshold: doc.lowStockThreshold,
    status: deriveStockStatus(doc.quantity, doc.lowStockThreshold),
    updatedBy: updater,
    updatedAt: doc.updatedAt,
  };
}

/**
 * Low and out-of-stock active ingredients for the Admin Dashboard widget.
 */
export const listLowStockAlerts = async () => {
  const rows = await Stock.aggregate([
    {
      $lookup: {
        from: Ingredient.collection.name,
        localField: "ingredient",
        foreignField: "_id",
        as: "ingredientDoc",
      },
    },
    { $unwind: "$ingredientDoc" },
    {
      $match: {
        "ingredientDoc.isActive": true,
        $expr: { $lte: ["$quantity", "$lowStockThreshold"] },
      },
    },
    {
      $sort: {
        quantity: 1,
        "ingredientDoc.name": 1,
      },
    },
  ]);

  let low = 0;
  let out = 0;
  const items = rows.map((row) => {
    const status = deriveStockStatus(row.quantity, row.lowStockThreshold);
    if (status === "out") out += 1;
    else low += 1;

    return {
      id: row._id.toString(),
      ingredient: {
        id: row.ingredientDoc._id.toString(),
        name: row.ingredientDoc.name,
        unit: row.ingredientDoc.unit,
      },
      quantity: row.quantity,
      lowStockThreshold: row.lowStockThreshold,
      status,
    };
  });

  return {
    items: items.slice(0, 8),
    counts: {
      low,
      out,
      total: items.length,
    },
  };
};

export const listStocks = async (query) => {
  const match = {};

  if (query.status === "out") {
    match.quantity = { $lte: 0 };
  } else if (query.status === "low") {
    match.quantity = { $gt: 0 };
    match.$expr = { $lte: ["$quantity", "$lowStockThreshold"] };
  } else if (query.status === "ok") {
    match.$expr = { $gt: ["$quantity", "$lowStockThreshold"] };
  }

  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search), "i");
    const matchingIngredients = await Ingredient.find({
      $or: [{ name: pattern }, { unit: pattern }],
    }).select("_id");
    match.ingredient = { $in: matchingIngredients.map((item) => item._id) };
  }

  const { page, limit } = query;

  const [docs, total, [summaryRow]] = await Promise.all([
    Stock.find(match)
      .populate("ingredient", "name unit isActive")
      .populate("updatedBy", "first_name last_name")
      .sort({ quantity: 1, updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Stock.countDocuments(match),
    Stock.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          outOfStock: {
            $sum: { $cond: [{ $lte: ["$quantity", 0] }, 1, 0] },
          },
          lowStock: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $gt: ["$quantity", 0] },
                    { $lte: ["$quantity", "$lowStockThreshold"] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          inStock: {
            $sum: { $cond: [{ $gt: ["$quantity", "$lowStockThreshold"] }, 1, 0] },
          },
        },
      },
    ]),
  ]);

  return {
    items: docs.map(toStockItem),
    summary: {
      total: summaryRow?.total ?? 0,
      inStock: summaryRow?.inStock ?? 0,
      lowStock: summaryRow?.lowStock ?? 0,
      outOfStock: summaryRow?.outOfStock ?? 0,
    },
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const createStock = async (data, userId) => {
  const ingredient = await Ingredient.findById(data.ingredientId);
  if (!ingredient) {
    throw new AppError("Selected ingredient not found", 404);
  }
  if (!ingredient.isActive) {
    throw new AppError("Cannot add stock for an inactive ingredient", 400);
  }

  const existing = await Stock.findOne({ ingredient: ingredient._id });
  if (existing) {
    throw new AppError(
      `Stock record already exists for ${ingredient.name}. Update the existing stock instead.`,
      409,
    );
  }

  try {
    const created = await Stock.create({
      ingredient: ingredient._id,
      quantity: roundQuantity(data.quantity),
      lowStockThreshold: roundQuantity(data.lowStockThreshold),
      updatedBy: userId ?? null,
    });
    await created.populate([
      { path: "ingredient", select: "name unit isActive" },
      { path: "updatedBy", select: "first_name last_name" },
    ]);
    return toStockItem(created);
  } catch (error) {
    if (error?.code === 11000) {
      throw new AppError("Stock record already exists for this ingredient", 409);
    }
    throw error;
  }
};

export const updateStock = async (id, data, userId) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Stock record not found", 404);
  }

  const stock = await Stock.findById(id);
  if (!stock) {
    throw new AppError("Stock record not found", 404);
  }

  if (data.quantity !== undefined) stock.quantity = roundQuantity(data.quantity);
  if (data.lowStockThreshold !== undefined) {
    stock.lowStockThreshold = roundQuantity(data.lowStockThreshold);
  }
  stock.updatedBy = userId ?? stock.updatedBy;

  await stock.save();
  await stock.populate([
    { path: "ingredient", select: "name unit isActive" },
    { path: "updatedBy", select: "first_name last_name" },
  ]);
  return toStockItem(stock);
};

export const adjustStock = async (id, { mode, quantity }, userId) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Stock record not found", 404);
  }

  const stock = await Stock.findById(id);
  if (!stock) {
    throw new AppError("Stock record not found", 404);
  }

  let nextQuantity = stock.quantity;
  if (mode === "add") {
    nextQuantity = roundQuantity(stock.quantity + quantity);
  } else if (mode === "deduct") {
    nextQuantity = roundQuantity(stock.quantity - quantity);
    if (nextQuantity < 0) {
      throw new AppError("Stock quantity cannot go below zero", 400);
    }
  } else if (mode === "set") {
    nextQuantity = roundQuantity(quantity);
  }

  stock.quantity = nextQuantity;
  stock.updatedBy = userId ?? stock.updatedBy;

  await stock.save();
  await stock.populate([
    { path: "ingredient", select: "name unit isActive" },
    { path: "updatedBy", select: "first_name last_name" },
  ]);
  return toStockItem(stock);
};

export const deleteStock = async (id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Stock record not found", 404);
  }

  const deleted = await Stock.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError("Stock record not found", 404);
  }

  return { id: deleted._id.toString() };
};
