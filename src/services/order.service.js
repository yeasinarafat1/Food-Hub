import mongoose from "mongoose";
import { AppError } from "../common/index.js";
import { RANGE_DAYS, rangeStart } from "../common/dateRange.js";
import { EXTRA_OPTIONS, PORTION_OPTIONS } from "../common/orderPricing.js";
import FoodItem from "../models/FoodItem.js";
import Order, { ORDER_STATUSES } from "../models/Order.js";
import Payment from "../models/Payment.js";
import Reservation from "../models/Reservation.js";
import RestaurantSetting, { DEFAULT_SETTING_KEY } from "../models/RestaurantSetting.js";
import {
  chargeFakePayment,
  fakeCashTransactionId,
  refundFakePayment,
} from "./fakePayment.service.js";

const DEFAULT_TAX_BPS = 800;
const DEFAULT_SERVICE_BPS = 500;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const toOrder = (order, tableOverride) => {
  const populatedTable =
    order.table && typeof order.table === "object" && order.table.number ? order.table : null;
  const table =
    tableOverride ??
    (populatedTable
      ? {
          id: populatedTable._id.toString(),
          number: populatedTable.number,
          seats: populatedTable.seats,
        }
      : null);

  return {
    id: order._id.toString(),
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    customerEmail: order.customerEmail ?? "",
    customer: order.customer ? order.customer.toString() : null,
    type: order.type,
    status: order.status,
    payment: {
      method: order.payment?.method ?? "cash",
      status: order.payment?.status ?? "pending",
      transactionId: order.payment?.transactionId ?? "",
      paidAt: order.payment?.paidAt ?? null,
      refundId: order.payment?.refundId ?? "",
      refundedAt: order.payment?.refundedAt ?? null,
    },
    items: (order.items ?? []).map((item) => ({
      menuItem: item.menuItem ? item.menuItem.toString() : null,
      name: item.name,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      lineTotal: item.lineTotal,
      options: item.options ?? [],
    })),
    subtotal: order.subtotal,
    taxAmount: order.taxAmount,
    serviceCharge: order.serviceCharge,
    deliveryFee: order.deliveryFee,
    discountAmount: order.discountAmount,
    total: order.total,
    table,
    deliveryAddress: order.deliveryAddress
      ? {
          street: order.deliveryAddress.street ?? "",
          city: order.deliveryAddress.city ?? "",
          area: order.deliveryAddress.area ?? "",
          note: order.deliveryAddress.note ?? "",
        }
      : null,
    reservation: order.reservation ? order.reservation.toString() : null,
    notes: order.notes ?? "",
    statusHistory: (order.statusHistory ?? []).map((entry) => ({
      status: entry.status,
      changedAt: entry.changedAt,
    })),
    createdAt: order.createdAt,
  };
};

async function getSettings() {
  const setting = await RestaurantSetting.findOne({ key: DEFAULT_SETTING_KEY }).lean();
  return {
    taxBps: setting?.taxBps ?? DEFAULT_TAX_BPS,
    serviceChargeBps: setting?.serviceChargeBps ?? DEFAULT_SERVICE_BPS,
    deliveryFeeEnabled: Boolean(setting?.deliveryFeeEnabled),
    deliveryFee: setting?.deliveryFee ?? 0,
  };
}

async function priceOrderItems(rawItems, type, settings) {
  const ids = [...new Set(rawItems.map((item) => item.menuItem))];
  const foods = await FoodItem.find({ _id: { $in: ids } });
  const foodById = new Map(foods.map((food) => [food._id.toString(), food]));

  const items = rawItems.map((raw) => {
    const food = foodById.get(raw.menuItem);
    if (!food || !food.available) {
      throw new AppError("One or more items are no longer available", 400);
    }

    const basePrice = food.discountPrice ?? food.price;
    const portionCode = raw.portion ?? "standard";
    const portion = PORTION_OPTIONS[portionCode] ?? PORTION_OPTIONS.standard;
    const extras = (raw.extras ?? [])
      .map((code) => EXTRA_OPTIONS[code])
      .filter(Boolean);

    const options = [];
    if (portionCode !== "standard") options.push(portion.label);
    extras.forEach((extra) => options.push(extra.label));

    const unitPrice =
      basePrice + portion.extraPoisha + extras.reduce((sum, extra) => sum + extra.extraPoisha, 0);
    const quantity = raw.quantity;

    return {
      menuItem: food._id.toString(),
      name: food.name,
      unitPrice,
      quantity,
      lineTotal: unitPrice * quantity,
      options,
    };
  });

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const taxAmount = Math.round((subtotal * settings.taxBps) / 10000);
  const serviceCharge = Math.round((subtotal * settings.serviceChargeBps) / 10000);
  const deliveryFee =
    type === "delivery" && settings.deliveryFeeEnabled ? settings.deliveryFee : 0;
  const discountAmount = 0;
  const total = subtotal + taxAmount + serviceCharge + deliveryFee - discountAmount;

  return {
    items,
    totals: {
      subtotal,
      taxAmount,
      serviceCharge,
      deliveryFee,
      discountAmount,
      total,
    },
  };
}

function orderNumberCandidate() {
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(
    now.getDate(),
  ).padStart(2, "0")}`;
  const randomPart = String(Math.floor(1000 + Math.random() * 9000));
  return `ORD-${datePart}-${randomPart}`;
}

async function createUniqueOrder(data) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    try {
      return await Order.create({ ...data, orderNumber: orderNumberCandidate() });
    } catch (error) {
      if (error?.code === 11000) continue;
      throw error;
    }
  }
  throw new AppError("Could not generate a unique order number", 500);
}

export const quoteOrder = async (data) => {
  const settings = await getSettings();
  const priced = await priceOrderItems(data.items, data.type, settings);

  return {
    items: priced.items,
    ...priced.totals,
    taxBps: settings.taxBps,
    serviceChargeBps: settings.serviceChargeBps,
    deliveryFeeEnabled: settings.deliveryFeeEnabled,
  };
};

async function resolveOrderContext({ data, user }) {
  if (!user?.id) {
    throw new AppError("Authentication required", 401);
  }

  const settings = await getSettings();
  let reservation = null;
  let tableId = null;
  let tableNumber = "";
  let tableOverride = null;
  let deliveryAddress = null;

  if (data.type === "dine-in") {
    if (!data.reservationId || !mongoose.isValidObjectId(data.reservationId)) {
      throw new AppError("Reservation not found", 404);
    }
    reservation = await Reservation.findById(data.reservationId).populate(
      "table",
      "number seats",
    );
    if (!reservation) {
      throw new AppError("Reservation not found", 404);
    }
    if (
      reservation.customer &&
      reservation.customer.toString() !== user.id
    ) {
      throw new AppError("You can only order for your own reservation", 403);
    }
    if (!["confirmed", "seated"].includes(reservation.status)) {
      throw new AppError("Reservation must be confirmed or seated to order", 400);
    }
    if (!reservation.table) {
      throw new AppError("Reservation table not found", 400);
    }

    tableId = reservation.table._id;
    tableNumber = reservation.table.number ?? "";
    tableOverride = {
      id: reservation.table._id.toString(),
      number: reservation.table.number,
      seats: reservation.table.seats,
    };
  } else {
    if (!data.deliveryAddress?.street || !data.deliveryAddress?.city) {
      throw new AppError("Delivery orders require street and city", 400);
    }
    if (data.reservationId) {
      throw new AppError("Delivery orders cannot reference a reservation", 400);
    }
    deliveryAddress = {
      street: data.deliveryAddress.street,
      city: data.deliveryAddress.city,
      area: data.deliveryAddress.area ?? "",
      note: data.deliveryAddress.note ?? "",
    };
  }

  const priced = await priceOrderItems(data.items, data.type, settings);
  return {
    reservation,
    tableId,
    tableNumber,
    tableOverride,
    deliveryAddress,
    priced,
  };
}

export const createPendingOrderForGateway = async ({
  data,
  user,
  method = "online",
  transactionId,
}) => {
  const {
    reservation,
    tableId,
    tableNumber,
    tableOverride,
    deliveryAddress,
    priced,
  } = await resolveOrderContext({ data, user });

  const order = await createUniqueOrder({
    customer: user.id,
    customerName: data.customerName,
    customerPhone: data.customerPhone,
    customerEmail: data.customerEmail ?? "",
    type: data.type,
    reservation: reservation?._id ?? null,
    table: tableId,
    tableNumber,
    deliveryAddress,
    items: priced.items,
    ...priced.totals,
    payment: {
      method,
      status: "pending",
      transactionId,
      paidAt: null,
    },
    status: "pending",
    statusHistory: [{ status: "pending", changedAt: new Date() }],
    notes: data.notes ?? "",
  });

  return {
    order: toOrder(order, tableOverride),
    orderDoc: order,
  };
};

export const createOrder = async ({ data, user }) => {
  const {
    reservation,
    tableId,
    tableNumber,
    tableOverride,
    deliveryAddress,
    priced,
  } = await resolveOrderContext({ data, user });

  const method = data.payment?.method ?? "cash";
  const charge = await chargeFakePayment({
    method,
    amount: priced.totals.total,
    card: data.payment?.card,
  });

  const order = await createUniqueOrder({
    customer: user.id,
    customerName: data.customerName,
    customerPhone: data.customerPhone,
    customerEmail: data.customerEmail ?? "",
    type: data.type,
    reservation: reservation?._id ?? null,
    table: tableId,
    tableNumber,
    deliveryAddress,
    items: priced.items,
    ...priced.totals,
    payment: {
      method,
      status: charge.status,
      transactionId: charge.transactionId,
      paidAt: charge.paidAt,
    },
    status: "pending",
    statusHistory: [{ status: "pending", changedAt: new Date() }],
    notes: data.notes ?? "",
  });

  await Payment.create({
    order: order._id,
    orderNumber: order.orderNumber,
    customer: user.id,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone,
    provider: method === "cash" ? "cash" : "fake",
    method,
    status: charge.status,
    amount: order.total,
    currency: "BDT",
    transactionId: charge.transactionId || undefined,
    paidAt: charge.paidAt,
  });

  return toOrder(order, tableOverride);
};

export const listMine = async (customerId) => {
  const orders = await Order.find({ customer: customerId })
    .populate("table", "number seats")
    .sort({ createdAt: -1 });

  return { orders: orders.map((order) => toOrder(order)) };
};

export const listOrders = async (query) => {
  const filter = {};

  if (query.status) filter.status = query.status;
  else if (query.uncompleted === "true") {
    filter.status = { $nin: ["completed", "cancelled"] };
  }
  if (query.type) filter.type = query.type;
  if (query.paymentStatus) filter["payment.status"] = query.paymentStatus;
  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) filter.createdAt.$gte = query.from;
    if (query.to) filter.createdAt.$lte = query.to;
  }
  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [
      { orderNumber: pattern },
      { customerName: pattern },
      { customerPhone: pattern },
    ];
  }

  const { page, limit } = query;
  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate("table", "number seats")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Order.countDocuments(filter),
  ]);

  return {
    orders: orders.map((order) => toOrder(order)),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

const ACTIVE_STATUSES = ORDER_STATUSES.filter((status) => status !== "cancelled");

function dayKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

const PAID_REVENUE = { $cond: [{ $eq: ["$payment.status", "paid"] }, "$total", 0] };

/**
 * Aggregates the admin dashboard widgets for one date range. Cancelled orders are
 * ignored everywhere, and revenue only counts orders whose payment is paid.
 */
export const getOrderStats = async (query) => {
  const start = rangeStart(query.range);
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const [[facet], uncompleted] = await Promise.all([
    Order.aggregate([
      { $match: { createdAt: { $gte: start }, status: { $ne: "cancelled" } } },
      {
        $facet: {
          totals: [
            {
              $group: {
                _id: null,
                orders: { $sum: 1 },
                revenue: { $sum: PAID_REVENUE },
              },
            },
          ],
          customers: [
            { $match: { customer: { $ne: null } } },
            { $group: { _id: "$customer" } },
            { $count: "count" },
          ],
          byStatus: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
          byDay: [
            {
              $group: {
                _id: {
                  $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone },
                },
                revenue: { $sum: PAID_REVENUE },
              },
            },
          ],
          dishes: [
            { $unwind: "$items" },
            { $group: { _id: "$items.name", quantity: { $sum: "$items.quantity" } } },
            { $sort: { quantity: -1, _id: 1 } },
            { $limit: 4 },
          ],
        },
      },
    ]),
    Order.countDocuments({ status: { $nin: ["completed", "cancelled"] } }),
  ]);

  const revenueByDay = new Map((facet.byDay ?? []).map((day) => [day._id, day.revenue]));
  const revenueSeries = [];
  const cursor = new Date(start);
  for (let index = 0; index < RANGE_DAYS[query.range]; index += 1) {
    const key = dayKey(cursor);
    revenueSeries.push({ date: key, revenue: revenueByDay.get(key) ?? 0 });
    cursor.setDate(cursor.getDate() + 1);
  }

  const totalOrders = facet.totals?.[0]?.orders ?? 0;
  const countsByStatus = new Map((facet.byStatus ?? []).map((item) => [item._id, item.count]));
  const statusBreakdown = ACTIVE_STATUSES.filter((status) => countsByStatus.has(status)).map(
    (status) => {
      const count = countsByStatus.get(status);
      return {
        status,
        count,
        share: totalOrders > 0 ? Math.round((count / totalOrders) * 100) : 0,
      };
    },
  );

  return {
    range: query.range,
    kpis: {
      revenue: facet.totals?.[0]?.revenue ?? 0,
      orders: totalOrders,
      uncompleted,
      customers: facet.customers?.[0]?.count ?? 0,
    },
    revenueSeries,
    statusBreakdown,
    popularDishes: (facet.dishes ?? []).map((dish) => ({
      name: dish._id,
      quantity: dish.quantity,
    })),
  };
};

export const updateOrderStatus = async (id, nextStatus) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Order not found", 404);
  }

  const order = await Order.findById(id);
  if (!order) {
    throw new AppError("Order not found", 404);
  }

  if (!order.canTransitionTo(nextStatus)) {
    throw new AppError(`Cannot change a ${order.status} order to ${nextStatus}`, 400);
  }

  if (nextStatus === "cancelled" && order.payment.status === "paid") {
    const refund = await refundFakePayment({
      transactionId: order.payment.transactionId,
      amount: order.total,
    });
    order.payment.status = "refunded";
    order.payment.refundId = refund.refundId;
    order.payment.refundedAt = refund.refundedAt;
  }

  order.status = nextStatus;
  order.statusHistory.push({ status: nextStatus, changedAt: new Date() });
  await order.save();

  if (order.payment.status === "refunded") {
    await Payment.findOneAndUpdate(
      { order: order._id },
      {
        $set: {
          status: "refunded",
          refundId: order.payment.refundId,
          refundedAt: order.payment.refundedAt,
        },
      },
    );
  }

  await order.populate("table", "number seats");
  return toOrder(order);
};

export const markOrderPaid = async (id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Order not found", 404);
  }

  const order = await Order.findById(id);
  if (!order) {
    throw new AppError("Order not found", 404);
  }

  if (order.status === "cancelled") {
    throw new AppError("Cannot mark a cancelled order as paid", 400);
  }
  if (order.payment.status !== "pending") {
    throw new AppError("Only pending payments can be marked as paid", 400);
  }
  if (order.payment.method !== "cash") {
    throw new AppError("Only cash payments can be marked as paid manually", 400);
  }

  order.payment.status = "paid";
  order.payment.paidAt = new Date();
  order.payment.transactionId = fakeCashTransactionId();
  await order.save();

  await Payment.findOneAndUpdate(
    { order: order._id },
    {
      $set: {
        status: "paid",
        paidAt: order.payment.paidAt,
        transactionId: order.payment.transactionId,
      },
    },
  );

  await order.populate("table", "number seats");
  return toOrder(order);
};

export const cancelOrdersForReservation = async (reservationId) => {
  const orders = await Order.find({
    reservation: reservationId,
    status: { $nin: ["completed", "cancelled"] },
  });

  if (orders.some((order) => ["preparing", "ready"].includes(order.status))) {
    throw new AppError(
      "Cannot cancel reservation while a linked order is being prepared",
      400,
    );
  }

  for (const order of orders) {
    if (order.payment.status === "paid") {
      const refund = await refundFakePayment({
        transactionId: order.payment.transactionId,
        amount: order.total,
      });
      order.payment.status = "refunded";
      order.payment.refundId = refund.refundId;
      order.payment.refundedAt = refund.refundedAt;
    }
    order.status = "cancelled";
    order.statusHistory.push({ status: "cancelled", changedAt: new Date() });
    await order.save();

    if (order.payment.status === "refunded") {
      await Payment.findOneAndUpdate(
        { order: order._id },
        {
          $set: {
            status: "refunded",
            refundId: order.payment.refundId,
            refundedAt: order.payment.refundedAt,
          },
        },
      );
    } else if (order.payment.status === "pending") {
      await Payment.findOneAndUpdate(
        { order: order._id },
        { $set: { status: "cancelled" } },
      );
    }
  }
};
