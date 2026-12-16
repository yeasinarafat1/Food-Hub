import mongoose from "mongoose";
import { AppError } from "../common/index.js";
import Reservation, { INACTIVE_RESERVATION_STATUSES } from "../models/Reservation.js";
import RestaurantSetting, { DEFAULT_SETTING_KEY } from "../models/RestaurantSetting.js";
import Table from "../models/Table.js";
import { cancelOrdersForReservation } from "./order.service.js";

const DEFAULT_DURATION_MINUTES = 60;
const DEFAULT_BUFFER_MINUTES = 15;
const NO_SHOW_GRACE_MINUTES = 15;
const LOCK_TTL_MS = 10_000;
const MAX_BOOKING_ATTEMPTS = 10;
const LOCK_RETRY_DELAY_MS = 40;

const ALLOWED_TRANSITIONS = {
  confirmed: ["seated", "cancelled", "no-show"],
  seated: ["completed"],
  completed: [],
  cancelled: [],
  "no-show": [],
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const addMinutes = (date, minutes) => new Date(date.getTime() + minutes * 60_000);

const toReservation = (reservation, tableOverride) => {
  const populatedTable =
    reservation.table && typeof reservation.table === "object" && reservation.table.number
      ? reservation.table
      : null;
  const table = tableOverride ?? populatedTable;

  return {
    id: reservation._id.toString(),
    customerName: reservation.customerName,
    phone: reservation.phone,
    guests: reservation.guests,
    startsAt: reservation.startsAt,
    endsAt: reservation.endsAt,
    durationMinutes: reservation.durationMinutes,
    status: reservation.status,
    notes: reservation.notes,
    table: table
      ? { id: table._id.toString(), number: table.number, seats: table.seats }
      : null,
    customer: reservation.customer ? reservation.customer.toString() : null,
    cancelledAt: reservation.cancelledAt,
    createdAt: reservation.createdAt,
  };
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function assertFuture(startsAt) {
  if (!(startsAt instanceof Date) || Number.isNaN(startsAt.getTime())) {
    throw new AppError("Invalid reservation time", 400);
  }
  if (startsAt.getTime() <= Date.now()) {
    throw new AppError("Reservation time must be in the future", 400);
  }
}

async function getBookingRules() {
  const setting = await RestaurantSetting.findOne({ key: DEFAULT_SETTING_KEY })
    .select("reservationDurationMinutes reservationBufferMinutes")
    .lean();

  return {
    durationMinutes: setting?.reservationDurationMinutes ?? DEFAULT_DURATION_MINUTES,
    bufferMinutes: setting?.reservationBufferMinutes ?? DEFAULT_BUFFER_MINUTES,
  };
}

function candidateFilter(guests) {
  return { isActive: true, seats: { $gte: guests } };
}

function conflictFilter(tableId, startsAt, rules) {
  // Both the new booking and existing bookings keep a cleaning buffer after
  // their slot, so overlap uses: existing.startsAt < newEnd + buffer and
  // existing.endsAt + buffer > newStart.
  const newEffectiveEnd = addMinutes(startsAt, rules.durationMinutes + rules.bufferMinutes);
  const existingEffectiveStart = addMinutes(startsAt, -rules.bufferMinutes);

  return {
    table: tableId,
    status: { $nin: INACTIVE_RESERVATION_STATUSES },
    startsAt: { $lt: newEffectiveEnd },
    endsAt: { $gt: existingEffectiveStart },
  };
}

async function findFreeTable(guests, startsAt, rules) {
  const candidates = await Table.find(candidateFilter(guests))
    .sort({ seats: 1, number: 1 })
    .select("_id number seats");

  for (const table of candidates) {
    const conflict = await Reservation.exists(conflictFilter(table._id, startsAt, rules));
    if (!conflict) return table;
  }

  return null;
}

async function acquireTableLock(tableId) {
  const lockId = new mongoose.Types.ObjectId().toString();
  const now = new Date();
  const table = await Table.findOneAndUpdate(
    {
      _id: tableId,
      isActive: true,
      $or: [{ bookingLockUntil: null }, { bookingLockUntil: { $lte: now } }],
    },
    { $set: { bookingLockId: lockId, bookingLockUntil: new Date(now.getTime() + LOCK_TTL_MS) } },
    { returnDocument: "after" },
  ).select("+bookingLockId +bookingLockUntil");

  return table ? { table, lockId } : null;
}

async function releaseTableLock(tableId, lockId, booked) {
  const update = { $set: { bookingLockId: null, bookingLockUntil: null } };
  if (booked) update.$inc = { bookingVersion: 1 };
  await Table.updateOne({ _id: tableId, bookingLockId: lockId }, update);
}

async function bookTable({ guests, startsAt, rules, details }) {
  for (let attempt = 0; attempt < MAX_BOOKING_ATTEMPTS; attempt += 1) {
    const candidates = await Table.find(candidateFilter(guests))
      .sort({ seats: 1, number: 1 })
      .select("_id number seats");

    if (candidates.length === 0) {
      throw new AppError("No table available for that time", 409);
    }

    let retryNeeded = false;

    for (const candidate of candidates) {
      const lock = await acquireTableLock(candidate._id);
      if (!lock) {
        retryNeeded = true;
        continue;
      }

      try {
        const conflict = await Reservation.exists(
          conflictFilter(candidate._id, startsAt, rules),
        );
        if (conflict) {
          await releaseTableLock(candidate._id, lock.lockId, false);
          continue;
        }

        const reservation = await Reservation.create({
          ...details,
          table: candidate._id,
          startsAt,
          durationMinutes: rules.durationMinutes,
          endsAt: addMinutes(startsAt, rules.durationMinutes),
          status: "confirmed",
        });

        await releaseTableLock(candidate._id, lock.lockId, true);
        return { reservation, table: candidate };
      } catch (error) {
        await releaseTableLock(candidate._id, lock.lockId, false).catch(() => {});
        throw error;
      }
    }

    if (!retryNeeded) break;
    await sleep(LOCK_RETRY_DELAY_MS);
  }

  throw new AppError("No table available for that time", 409);
}

export const checkAvailability = async ({ startsAt, guests }) => {
  assertFuture(startsAt);
  const rules = await getBookingRules();
  const table = await findFreeTable(guests, startsAt, rules);

  return {
    available: Boolean(table),
    startsAt,
    endsAt: addMinutes(startsAt, rules.durationMinutes),
    durationMinutes: rules.durationMinutes,
    bufferMinutes: rules.bufferMinutes,
    table: table
      ? { id: table._id.toString(), number: table.number, seats: table.seats }
      : null,
  };
};

export const createReservation = async ({ data, customerId }) => {
  assertFuture(data.startsAt);
  const rules = await getBookingRules();

  const details = {
    customer: customerId ?? null,
    customerName: data.customerName,
    phone: data.phone,
    guests: data.guests,
    notes: data.notes ?? "",
  };

  const { reservation, table } = await bookTable({
    guests: data.guests,
    startsAt: data.startsAt,
    rules,
    details,
  });

  return toReservation(reservation, table);
};

export const listMine = async (customerId) => {
  const reservations = await Reservation.find({ customer: customerId })
    .populate("table", "number seats")
    .sort({ startsAt: 1 });

  return { reservations: reservations.map((reservation) => toReservation(reservation)) };
};

export const listReservations = async (query) => {
  const filter = {};

  if (query.status) filter.status = query.status;
  if (query.from || query.to) {
    filter.startsAt = {};
    if (query.from) filter.startsAt.$gte = query.from;
    if (query.to) filter.startsAt.$lte = query.to;
  }
  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [{ customerName: pattern }, { phone: pattern }];
  }

  const { page, limit } = query;
  const [reservations, total] = await Promise.all([
    Reservation.find(filter)
      .populate("table", "number seats")
      .sort({ startsAt: query.sort === "desc" ? -1 : 1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Reservation.countDocuments(filter),
  ]);

  return {
    reservations: reservations.map((reservation) => toReservation(reservation)),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const updateReservationStatus = async (id, nextStatus) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Reservation not found", 404);
  }

  const reservation = await Reservation.findById(id);
  if (!reservation) {
    throw new AppError("Reservation not found", 404);
  }

  const allowed = ALLOWED_TRANSITIONS[reservation.status] ?? [];
  if (!allowed.includes(nextStatus)) {
    throw new AppError(
      `Cannot change a ${reservation.status} reservation to ${nextStatus}`,
      400,
    );
  }

  if (
    nextStatus === "no-show" &&
    Date.now() < addMinutes(reservation.startsAt, NO_SHOW_GRACE_MINUTES).getTime()
  ) {
    throw new AppError(
      "No-show can only be marked 15 minutes after the reservation start time",
      400,
    );
  }

  if (nextStatus === "cancelled") {
    await cancelOrdersForReservation(reservation._id);
  }

  reservation.status = nextStatus;
  if (nextStatus === "cancelled") {
    reservation.cancelledAt = new Date();
  }
  await reservation.save();

  await reservation.populate("table", "number seats");
  return toReservation(reservation);
};
