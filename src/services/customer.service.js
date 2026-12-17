import mongoose from "mongoose";
import { AppError } from "../common/index.js";
import Order from "../models/Order.js";
import User from "../models/User.js";

const RECENT_ORDER_LIMIT = 10;
const CUSTOMER_ROLE = "customer";

/** Revenue counts only paid orders, matching the dashboard rule. */
const PAID_REVENUE = { $cond: [{ $eq: ["$payment.status", "paid"] }, "$total", 0] };

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildSearchFilter(search) {
  if (!search) return {};
  const pattern = new RegExp(escapeRegex(search), "i");
  return {
    $or: [
      { first_name: pattern },
      { last_name: pattern },
      { email: pattern },
      { phone_number: pattern },
      {
        $expr: {
          $regexMatch: {
            input: { $concat: ["$first_name", " ", "$last_name"] },
            regex: escapeRegex(search),
            options: "i",
          },
        },
      },
    ],
  };
}

/** Adds non-cancelled order count and paid spending (poisha) to each customer. */
function customerStatsStages() {
  return [
    {
      $lookup: {
        from: Order.collection.name,
        let: { customerId: "$_id" },
        pipeline: [
          {
            $match: {
              $expr: { $eq: ["$customer", "$$customerId"] },
              status: { $ne: "cancelled" },
            },
          },
          {
            $group: {
              _id: null,
              totalOrders: { $sum: 1 },
              totalSpent: { $sum: PAID_REVENUE },
            },
          },
        ],
        as: "orderStats",
      },
    },
    {
      $addFields: {
        totalOrders: { $ifNull: [{ $first: "$orderStats.totalOrders" }, 0] },
        totalSpent: { $ifNull: [{ $first: "$orderStats.totalSpent" }, 0] },
      },
    },
    {
      $project: {
        first_name: 1,
        last_name: 1,
        email: 1,
        phone_number: 1,
        isActive: 1,
        createdAt: 1,
        totalOrders: 1,
        totalSpent: 1,
      },
    },
  ];
}

const toCustomer = (doc) => ({
  id: doc._id.toString(),
  name: `${doc.first_name} ${doc.last_name}`.trim(),
  email: doc.email,
  phone: doc.phone_number,
  isActive: doc.isActive,
  createdAt: doc.createdAt,
  totalOrders: doc.totalOrders ?? 0,
  totalSpent: doc.totalSpent ?? 0,
});

export const listCustomers = async ({ page, limit, search }) => {
  const [result] = await User.aggregate([
    { $match: { role: CUSTOMER_ROLE, ...buildSearchFilter(search) } },
    ...customerStatsStages(),
    { $sort: { totalSpent: -1, createdAt: -1, _id: 1 } },
    {
      $facet: {
        customers: [{ $skip: (page - 1) * limit }, { $limit: limit }],
        total: [{ $count: "count" }],
      },
    },
  ]);

  const total = result?.total?.[0]?.count ?? 0;

  return {
    customers: (result?.customers ?? []).map(toCustomer),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const getCustomer = async (id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Customer not found", 404);
  }

  const customerId = new mongoose.Types.ObjectId(id);
  const [result] = await User.aggregate([
    { $match: { _id: customerId, role: CUSTOMER_ROLE } },
    ...customerStatsStages(),
    { $limit: 1 },
  ]);

  if (!result) {
    throw new AppError("Customer not found", 404);
  }

  const orders = await Order.find({ customer: customerId, status: { $ne: "cancelled" } })
    .sort({ createdAt: -1 })
    .limit(RECENT_ORDER_LIMIT)
    .select("orderNumber status total createdAt");

  return {
    customer: toCustomer(result),
    orders: orders.map((order) => ({
      id: order._id.toString(),
      orderNumber: order.orderNumber,
      status: order.status,
      total: order.total,
      createdAt: order.createdAt,
    })),
  };
};
