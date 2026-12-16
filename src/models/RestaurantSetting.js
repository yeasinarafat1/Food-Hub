import mongoose from "mongoose";

export const DEFAULT_SETTING_KEY = "default";

const integerValidator = {
  validator: (value) => Number.isInteger(value),
  message: "{PATH} must be an integer",
};

const profileSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, default: "FoodHub Bistro & Kitchen" },
    phone: { type: String, trim: true, default: "+1 (555) 842-1900" },
    email: { type: String, trim: true, lowercase: true, default: "hello@foodhubkitchen.com" },
    address: {
      type: String,
      trim: true,
      default: "742 Evergreen Terrace, Suite 100, Portland, OR",
    },
    hours: { type: String, trim: true, default: "Mon – Sun: 10:00 AM – 11:00 PM" },
  },
  { _id: false, versionKey: false },
);

const preferencesSchema = new mongoose.Schema(
  {
    acceptOnlineOrders: { type: Boolean, default: true },
    kitchenSoundAlerts: { type: Boolean, default: true },
    lowStockEmailAlerts: { type: Boolean, default: true },
  },
  { _id: false, versionKey: false },
);

const restaurantSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      default: DEFAULT_SETTING_KEY,
    },
    profile: {
      type: profileSchema,
      default: () => ({}),
    },
    taxBps: {
      type: Number,
      min: 0,
      max: 10000,
      default: 800,
      validate: integerValidator,
    },
    serviceChargeBps: {
      type: Number,
      min: 0,
      max: 10000,
      default: 500,
      validate: integerValidator,
    },
    deliveryFeeEnabled: {
      type: Boolean,
      default: false,
    },
    deliveryFee: {
      type: Number,
      min: 0,
      default: 0,
      validate: {
        validator: (value) => Number.isInteger(value) && value >= 0,
        message: "{PATH} must be a non-negative integer in poisha",
      },
    },
    reservationDurationMinutes: {
      type: Number,
      min: 15,
      max: 240,
      default: 60,
      validate: integerValidator,
    },
    reservationBufferMinutes: {
      type: Number,
      min: 0,
      max: 60,
      default: 15,
      validate: integerValidator,
    },
    preferences: {
      type: preferencesSchema,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

const RestaurantSetting = mongoose.model("RestaurantSetting", restaurantSettingSchema);

export default RestaurantSetting;
