import mongoose from "mongoose";

const ingredientSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    unit: {
      type: String,
      trim: true,
      default: "pcs",
    },
    stockQuantity: {
      type: Number,
      required: true,
      min: 0,
    },
    lowStockThreshold: {
      type: Number,
      required: true,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

ingredientSchema.index({ stockQuantity: 1, lowStockThreshold: 1 });

const Ingredient = mongoose.model("Ingredient", ingredientSchema);

export default Ingredient;
