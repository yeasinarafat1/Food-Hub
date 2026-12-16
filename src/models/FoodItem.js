import mongoose from "mongoose";

const poishaValidator = {
  validator: (value) => Number.isInteger(value) && value >= 0,
  message: "{PATH} must be a non-negative integer in poisha",
};

const foodItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    price: {
      type: Number,
      required: true,
      validate: poishaValidator,
    },
    discountPrice: {
      type: Number,
      default: null,
      validate: {
        validator(value) {
          if (value === null || value === undefined) return true;
          if (!Number.isInteger(value) || value < 0) return false;
          // In update validators `this` is a Query, not the document.
          const update = typeof this.getUpdate === "function" ? this.getUpdate() : null;
          const price =
            typeof this.price === "number" ? this.price : (update?.$set?.price ?? update?.price);
          if (typeof price !== "number") return true;
          return value < price;
        },
        message: "discountPrice must be a non-negative integer in poisha less than price",
      },
    },
    available: {
      type: Boolean,
      default: true,
    },
    featured: {
      type: Boolean,
      default: false,
    },
    imageUrl: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

foodItemSchema.index({ category: 1, available: 1 });
foodItemSchema.index({ featured: 1 });

const FoodItem = mongoose.model("FoodItem", foodItemSchema);

export default FoodItem;
