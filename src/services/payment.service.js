import mongoose from "mongoose";
import { rangeStart } from "../common/dateRange.js";
import Expense from "../models/Expense.js";
import Order, { PAYMENT_METHODS } from "../models/Order.js";
import Payment from "../models/Payment.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toTransaction(order) {
  return {
    id: order._id.toString(),
    orderNumber: order.orderNumber,
    transactionId: order.payment?.transactionId ?? "",
    customerName: order.customerName,
    method: order.payment?.method ?? "cash",
    status: order.payment?.status ?? "pending",
    amount: order.total,
    paidAt: order.payment?.paidAt ?? null,
    refundedAt: order.payment?.refundedAt ?? null,
    createdAt: order.createdAt,
  };
}

/**
 * Aggregates paid revenue (non-cancelled orders), operating expenses, net profit,
 * payment status counts, and paid-revenue method shares for one date range.
 */
export const getPaymentSummary = async (query) => {
  const start = rangeStart(query.range);

  const [[orderFacet], [expenseTotals]] = await Promise.all([
    Order.aggregate([
      { $match: { createdAt: { $gte: start } } },
      {
        $facet: {
          paidRevenue: [
            { $match: { status: { $ne: "cancelled" }, "payment.status": "paid" } },
            {
              $group: {
                _id: "$payment.method",
                amount: { $sum: "$total" },
                count: { $sum: 1 },
              },
            },
          ],
          pendingCount: [
            { $match: { status: { $ne: "cancelled" }, "payment.status": "pending" } },
            { $count: "count" },
          ],
          refundedCount: [
            { $match: { "payment.status": "refunded" } },
            { $count: "count" },
          ],
        },
      },
    ]),
    Expense.aggregate([
      { $match: { date: { $gte: start } } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
  ]);

  const paidByMethod = new Map(
    (orderFacet?.paidRevenue ?? []).map((entry) => [entry._id, entry]),
  );

  let revenue = 0;
  let paidCount = 0;
  for (const entry of paidByMethod.values()) {
    revenue += entry.amount;
    paidCount += entry.count;
  }

  const expenses = expenseTotals?.total ?? 0;
  const methods = PAYMENT_METHODS.map((method) => {
    const amount = paidByMethod.get(method)?.amount ?? 0;
    return {
      method,
      amount,
      share: revenue > 0 ? Math.round((amount / revenue) * 100) : 0,
    };
  });

  return {
    range: query.range,
    revenue,
    expenses,
    net: revenue - expenses,
    counts: {
      paid: paidCount,
      pending: orderFacet?.pendingCount?.[0]?.count ?? 0,
      refunded: orderFacet?.refundedCount?.[0]?.count ?? 0,
    },
    methods,
  };
};

export const listTransactions = async (query) => {
  const filter = {
    createdAt: { $gte: rangeStart(query.range) },
  };

  if (query.method) filter["payment.method"] = query.method;
  if (query.status) filter["payment.status"] = query.status;
  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [
      { orderNumber: pattern },
      { "payment.transactionId": pattern },
      { customerName: pattern },
    ];
  }

  const { page, limit } = query;
  const [orders, total] = await Promise.all([
    Order.find(filter)
      .select("orderNumber customerName total payment createdAt")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Order.countDocuments(filter),
  ]);

  return {
    transactions: orders.map(toTransaction),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

function toPaymentRecord(doc) {
  return {
    id: doc._id.toString(),
    orderId: doc.order?.toString() ?? "",
    orderNumber: doc.orderNumber,
    customerId: doc.customer?.toString() ?? null,
    customerName: doc.customerName,
    customerEmail: doc.customerEmail ?? "",
    customerPhone: doc.customerPhone ?? "",
    provider: doc.provider,
    method: doc.method,
    status: doc.status,
    amount: doc.amount,
    currency: doc.currency ?? "BDT",
    transactionId: doc.transactionId ?? "",
    valId: doc.valId ?? "",
    bankTranId: doc.bankTranId ?? "",
    cardType: doc.cardType ?? "",
    cardBrand: doc.cardBrand ?? "",
    paidAt: doc.paidAt ?? null,
    refundId: doc.refundId ?? "",
    refundedAt: doc.refundedAt ?? null,
    createdAt: doc.createdAt,
  };
}

export const listPaymentRecords = async (query) => {
  const filter = {};
  if (query.range && query.range !== "all") {
    filter.createdAt = { $gte: rangeStart(query.range) };
  }
  if (query.provider) filter.provider = query.provider;
  if (query.status) filter.status = query.status;
  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [
      { orderNumber: pattern },
      { transactionId: pattern },
      { bankTranId: pattern },
      { customerName: pattern },
      { customerPhone: pattern },
    ];
  }

  const summaryMatch = {};
  if (query.range && query.range !== "all") {
    summaryMatch.createdAt = { $gte: rangeStart(query.range) };
  }

  const { page, limit } = query;
  const [docs, total, [summaryRow]] = await Promise.all([
    Payment.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Payment.countDocuments(filter),
    Payment.aggregate([
      { $match: summaryMatch },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          paid: { $sum: { $cond: [{ $eq: ["$status", "paid"] }, 1, 0] } },
          pending: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } },
          failed: {
            $sum: {
              $cond: [{ $in: ["$status", ["failed", "cancelled"]] }, 1, 0],
            },
          },
          refunded: { $sum: { $cond: [{ $eq: ["$status", "refunded"] }, 1, 0] } },
          paidAmount: {
            $sum: { $cond: [{ $eq: ["$status", "paid"] }, "$amount", 0] },
          },
        },
      },
    ]),
  ]);

  return {
    records: docs.map(toPaymentRecord),
    summary: {
      total: summaryRow?.total ?? 0,
      paid: summaryRow?.paid ?? 0,
      pending: summaryRow?.pending ?? 0,
      failed: summaryRow?.failed ?? 0,
      refunded: summaryRow?.refunded ?? 0,
      paidAmount: summaryRow?.paidAmount ?? 0,
    },
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const listMyPayments = async (customerId, query) => {
  const customerObjectId = new mongoose.Types.ObjectId(customerId);
  const { page, limit } = query;

  const [docs, total, [totalsRow]] = await Promise.all([
    Payment.find({ customer: customerObjectId })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Payment.countDocuments({ customer: customerObjectId }),
    Payment.aggregate([
      { $match: { customer: customerObjectId } },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          totalPaid: {
            $sum: { $cond: [{ $eq: ["$status", "paid"] }, "$amount", 0] },
          },
        },
      },
    ]),
  ]);

  return {
    payments: docs.map(toPaymentRecord),
    summary: {
      count: totalsRow?.count ?? 0,
      totalPaid: totalsRow?.totalPaid ?? 0,
    },
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};
