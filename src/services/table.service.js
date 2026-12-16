import mongoose from "mongoose";
import { AppError } from "../common/index.js";
import Table from "../models/Table.js";

const toTable = (table) => ({
  id: table._id.toString(),
  number: table.number,
  seats: table.seats,
  status: table.status,
  isActive: table.isActive,
  createdAt: table.createdAt,
});

export const listTables = async (query) => {
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.isActive === "true") filter.isActive = true;
  else if (query.isActive === "false") filter.isActive = false;

  const { page, limit } = query;
  const [tables, total] = await Promise.all([
    Table.find(filter)
      .sort({ number: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Table.countDocuments(filter),
  ]);

  return {
    tables: tables.map(toTable),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const createTable = async (data) => {
  try {
    const table = await Table.create({
      number: data.number,
      seats: data.seats,
      status: "available",
      isActive: true,
    });
    return toTable(table);
  } catch (error) {
    if (error?.code === 11000) {
      throw new AppError("A table with this number already exists", 409);
    }
    throw error;
  }
};

export const updateTableStatus = async (id, status) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Table not found", 404);
  }

  const table = await Table.findByIdAndUpdate(
    id,
    { $set: { status } },
    { returnDocument: "after", runValidators: true },
  );
  if (!table) {
    throw new AppError("Table not found", 404);
  }

  return toTable(table);
};
