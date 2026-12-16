import mongoose from "mongoose";

export const RESERVATION_STATUSES = [
  "confirmed",
  "seated",
  "completed",
  "cancelled",
  "no-show",
];

export const INACTIVE_RESERVATION_STATUSES = ["cancelled", "no-show", "completed"];

const integerValidator = {
  validator: (value) => Number.isInteger(value),
  message: "{PATH} must be an integer",
};

const reservationSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    guests: {
      type: Number,
      required: true,
      min: 1,
      max: 20,
      validate: integerValidator,
    },
    table: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Table",
      required: true,
    },
    startsAt: {
      type: Date,
      required: true,
    },
    durationMinutes: {
      type: Number,
      min: 15,
      max: 240,
      default: 60,
      validate: integerValidator,
    },
    endsAt: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: RESERVATION_STATUSES,
      default: "confirmed",
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

reservationSchema.pre("validate", function setEndsAt() {
  if (this.startsAt && this.durationMinutes) {
    this.endsAt = new Date(this.startsAt.getTime() + this.durationMinutes * 60 * 1000);
  }
});

reservationSchema.index({ table: 1, startsAt: 1, endsAt: 1, status: 1 });

const Reservation = mongoose.model("Reservation", reservationSchema);

export default Reservation;
