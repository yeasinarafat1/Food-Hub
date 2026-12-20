import mongoose from "mongoose";
import { PAYMENT_METHODS } from "./Order.js";

export const PAYMENT_PROVIDERS = ["sslcommerz", "cash", "fake"];

export const PAYMENT_RECORD_STATUSES = [
  "pending",
  "paid",
  "failed",
  "cancelled",
  "refunded",
];

const poishaValidator = {
  validator: (value) => Number.isInteger(value) && value >= 0,
  message: "{PATH} must be a non-negative integer in poisha",
};

const paymentRecordSchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    orderNumber: {
      type: String,
      required: true,
      trim: true,
      maxlength: 30,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    customerEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },
    customerPhone: {
      type: String,
      trim: true,
      default: "",
    },
    provider: {
      type: String,
      enum: PAYMENT_PROVIDERS,
      default: "sslcommerz",
    },
    method: {
      type: String,
      enum: PAYMENT_METHODS,
      default: "online",
    },
    status: {
      type: String,
      enum: PAYMENT_RECORD_STATUSES,
      default: "pending",
    },
    amount: {
      type: Number,
      required: true,
      validate: poishaValidator,
    },
    currency: {
      type: String,
      trim: true,
      uppercase: true,
      default: "BDT",
    },
    transactionId: {
      type: String,
      trim: true,
      default: undefined,
    },
    valId: {
      type: String,
      trim: true,
      default: "",
    },
    bankTranId: {
      type: String,
      trim: true,
      default: "",
    },
    cardType: {
      type: String,
      trim: true,
      default: "",
    },
    cardBrand: {
      type: String,
      trim: true,
      default: "",
    },
    paidAt: {
      type: Date,
      default: null,
    },
    refundId: {
      type: String,
      trim: true,
      default: "",
    },
    refundedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

paymentRecordSchema.index({ transactionId: 1 }, { unique: true, sparse: true });
paymentRecordSchema.index({ customer: 1, createdAt: -1 });
paymentRecordSchema.index({ status: 1, createdAt: -1 });
paymentRecordSchema.index({ order: 1 });

const Payment = mongoose.model("Payment", paymentRecordSchema);

export default Payment;
