import mongoose from "mongoose";
import { AppError } from "../common/index.js";
import { rangeStart } from "../common/dateRange.js";
import Expense from "../models/Expense.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toExpense(expense) {
  const author =
    expense.createdBy && typeof expense.createdBy === "object" && expense.createdBy._id
      ? {
          id: expense.createdBy._id.toString(),
          name: `${expense.createdBy.first_name ?? ""} ${expense.createdBy.last_name ?? ""}`.trim(),
        }
      : null;

  return {
    id: expense._id.toString(),
    title: expense.title,
    category: expense.category,
    amount: expense.amount,
    date: expense.date,
    note: expense.note ?? "",
    createdBy: author,
    createdAt: expense.createdAt,
  };
}

export const listExpenses = async (query) => {
  const filter = {
    date: { $gte: rangeStart(query.range) },
  };

  if (query.category) filter.category = query.category;
  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [{ title: pattern }, { note: pattern }];
  }

  const { page, limit } = query;
  const [expenses, total] = await Promise.all([
    Expense.find(filter)
      .populate("createdBy", "first_name last_name")
      .sort({ date: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Expense.countDocuments(filter),
  ]);

  return {
    expenses: expenses.map(toExpense),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const createExpense = async (data, userId) => {
  const created = await Expense.create({
    title: data.title,
    category: data.category,
    amount: data.amount,
    date: data.date ?? new Date(),
    note: data.note ?? "",
    createdBy: userId ?? null,
  });

  await created.populate("createdBy", "first_name last_name");
  return toExpense(created);
};

export const updateExpense = async (id, data) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Expense not found", 404);
  }

  const expense = await Expense.findById(id);
  if (!expense) {
    throw new AppError("Expense not found", 404);
  }

  if (data.title !== undefined) expense.title = data.title;
  if (data.category !== undefined) expense.category = data.category;
  if (data.amount !== undefined) expense.amount = data.amount;
  if (data.date !== undefined) expense.date = data.date;
  if (data.note !== undefined) expense.note = data.note;

  await expense.save();
  await expense.populate("createdBy", "first_name last_name");
  return toExpense(expense);
};

export const deleteExpense = async (id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Expense not found", 404);
  }

  const deleted = await Expense.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError("Expense not found", 404);
  }

  return { id: deleted._id.toString() };
};
