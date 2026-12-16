import mongoose from "mongoose";

export const TABLE_STATUSES = ["available", "occupied", "reserved"];

const integerValidator = {
  validator: (value) => Number.isInteger(value),
  message: "{PATH} must be an integer",
};

const tableSchema = new mongoose.Schema(
  {
    number: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
      minlength: 1,
      maxlength: 10,
    },
    seats: {
      type: Number,
      required: true,
      min: 1,
      max: 50,
      validate: integerValidator,
    },
    status: {
      type: String,
      enum: TABLE_STATUSES,
      default: "available",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    bookingVersion: {
      type: Number,
      min: 0,
      default: 0,
      validate: integerValidator,
    },
    // Short-lived lock so two booking requests cannot pick the same table on a
    // standalone MongoDB (no multi-document transactions). Expires on crash.
    bookingLockId: {
      type: String,
      default: null,
      select: false,
    },
    bookingLockUntil: {
      type: Date,
      default: null,
      select: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

tableSchema.index({ status: 1 });
tableSchema.index({ seats: 1, isActive: 1 });

const Table = mongoose.model("Table", tableSchema);

export default Table;
