import mongoose from "mongoose";

export const ORDER_TYPES = ["dine-in", "delivery"];

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "completed",
  "cancelled",
];

export const ORDER_STATUS_TRANSITIONS = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["completed"],
  completed: [],
  cancelled: [],
};

export const PAYMENT_METHODS = ["card", "online", "cash"];
export const PAYMENT_STATUSES = ["pending", "paid", "refunded"];

const poishaValidator = {
  validator: (value) => Number.isInteger(value) && value >= 0,
  message: "{PATH} must be a non-negative integer in poisha",
};

const orderItemSchema = new mongoose.Schema(
  {
    menuItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FoodItem",
      default: null,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    unitPrice: {
      type: Number,
      required: true,
      validate: poishaValidator,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      max: 99,
      validate: {
        validator: (value) => Number.isInteger(value),
        message: "{PATH} must be an integer",
      },
    },
    lineTotal: {
      type: Number,
      default: 0,
      validate: poishaValidator,
    },
    options: {
      type: [String],
      default: [],
    },
  },
  { versionKey: false },
);

const deliveryAddressSchema = new mongoose.Schema(
  {
    street: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "" },
    area: { type: String, trim: true, default: "" },
    note: { type: String, trim: true, maxlength: 200, default: "" },
  },
  { _id: false, versionKey: false },
);

const paymentSchema = new mongoose.Schema(
  {
    method: {
      type: String,
      enum: PAYMENT_METHODS,
      default: "cash",
    },
    status: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: "pending",
    },
    transactionId: {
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
  { _id: false, versionKey: false },
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ORDER_STATUSES,
      required: true,
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false, versionKey: false },
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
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
    customerPhone: {
      type: String,
      required: true,
      trim: true,
    },
    customerEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },
    type: {
      type: String,
      enum: ORDER_TYPES,
      required: true,
    },
    reservation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Reservation",
      default: null,
    },
    table: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Table",
      default: null,
    },
    tableNumber: {
      type: String,
      trim: true,
      default: "",
    },
    deliveryAddress: {
      type: deliveryAddressSchema,
      default: null,
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items) => Array.isArray(items) && items.length > 0,
        message: "Order must contain at least one item",
      },
    },
    subtotal: {
      type: Number,
      default: 0,
      validate: poishaValidator,
    },
    taxAmount: {
      type: Number,
      default: 0,
      validate: poishaValidator,
    },
    serviceCharge: {
      type: Number,
      default: 0,
      validate: poishaValidator,
    },
    deliveryFee: {
      type: Number,
      default: 0,
      validate: poishaValidator,
    },
    discountAmount: {
      type: Number,
      default: 0,
      validate: poishaValidator,
    },
    total: {
      type: Number,
      required: true,
      validate: {
        validator(value) {
          if (!Number.isInteger(value) || value < 0) return false;
          const expected =
            (this.subtotal ?? 0) +
            (this.taxAmount ?? 0) +
            (this.serviceCharge ?? 0) +
            (this.deliveryFee ?? 0) -
            (this.discountAmount ?? 0);
          return value === expected;
        },
        message:
          "total must be a non-negative integer in poisha equal to subtotal + taxAmount + serviceCharge + deliveryFee - discountAmount",
      },
    },
    payment: {
      type: paymentSchema,
      default: () => ({}),
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: "pending",
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
    estimatedReadyAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

orderSchema.pre("validate", function prepareOrder() {
  if (Array.isArray(this.items)) {
    for (const item of this.items) {
      if (Number.isInteger(item.unitPrice) && Number.isInteger(item.quantity)) {
        item.lineTotal = item.unitPrice * item.quantity;
      }
    }
  }

  if (this.type === "dine-in" && !this.reservation) {
    this.invalidate("reservation", "Dine-in orders require a reservation");
  }

  if (this.type === "delivery") {
    if (this.reservation) {
      this.invalidate("reservation", "Delivery orders cannot reference a reservation");
    }
    if (!this.deliveryAddress?.street || !this.deliveryAddress?.city) {
      this.invalidate("deliveryAddress", "Delivery orders require street and city");
    }
  }
});

orderSchema.methods.canTransitionTo = function canTransitionTo(nextStatus) {
  const allowed = ORDER_STATUS_TRANSITIONS[this.status] ?? [];
  return allowed.includes(nextStatus);
};

orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ customer: 1, createdAt: -1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ "payment.status": 1, createdAt: -1 });
orderSchema.index({ reservation: 1 });

const Order = mongoose.model("Order", orderSchema);

export default Order;
