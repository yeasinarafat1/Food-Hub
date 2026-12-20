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
      maxlength: 20,
      default: "pcs",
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

ingredientSchema.index({ isActive: 1, name: 1 });

const Ingredient = mongoose.model("Ingredient", ingredientSchema);

export default Ingredient;
