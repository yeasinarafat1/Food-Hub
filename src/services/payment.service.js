import { rangeStart } from "../common/dateRange.js";
import Expense from "../models/Expense.js";
import Order, { PAYMENT_METHODS } from "../models/Order.js";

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
