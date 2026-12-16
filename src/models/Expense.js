import mongoose from "mongoose";

export const EXPENSE_CATEGORIES = [
  "ingredients",
  "utilities",
  "equipment",
  "payroll",
  "other",
];

const expenseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    category: {
      type: String,
      enum: EXPENSE_CATEGORIES,
      default: "ingredients",
    },
    amount: {
      type: Number,
      required: true,
      validate: {
        validator: (value) => Number.isInteger(value) && value >= 0,
        message: "{PATH} must be a non-negative integer in poisha",
      },
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

expenseSchema.index({ date: -1 });

const Expense = mongoose.model("Expense", expenseSchema);

export default Expense;
