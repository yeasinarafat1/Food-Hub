import mongoose from "mongoose";

export const STOCK_STATUSES = ["ok", "low", "out"];

const stockSchema = new mongoose.Schema(
  {
    ingredient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Ingredient",
      required: true,
      unique: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
    },
    lowStockThreshold: {
      type: Number,
      required: true,
      min: 0,
    },
    updatedBy: {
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

stockSchema.index({ quantity: 1, lowStockThreshold: 1 });

const Stock = mongoose.model("Stock", stockSchema);

export default Stock;
