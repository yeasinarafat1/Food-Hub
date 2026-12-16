import {
  createOrder as createOrderService,
  getOrderStats as getOrderStatsService,
  listMine as listMineService,
  listOrders as listOrdersService,
  markOrderPaid as markOrderPaidService,
  quoteOrder as quoteOrderService,
  updateOrderStatus as updateOrderStatusService,
} from "../services/order.service.js";

export const quoteOrder = async (req, res) => {
  const result = await quoteOrderService(req.body);

  res.status(200).json({ success: true, data: result });
};

export const createOrder = async (req, res) => {
  const order = await createOrderService({ data: req.body, user: req.user ?? null });

  res.status(201).json({
    success: true,
    message: "Order placed successfully",
    data: { order },
  });
};

export const listMyOrders = async (req, res) => {
  const result = await listMineService(req.user.id);

  res.status(200).json({ success: true, data: result });
};

export const listOrders = async (req, res) => {
  const result = await listOrdersService(req.validatedQuery);

  res.status(200).json({ success: true, data: result });
};

export const getOrderStats = async (req, res) => {
  const stats = await getOrderStatsService(req.validatedQuery);

  res.status(200).json({ success: true, data: stats });
};

export const updateOrderStatus = async (req, res) => {
  const order = await updateOrderStatusService(req.params.id, req.body.status);

  res.status(200).json({
    success: true,
    message: "Order status updated",
    data: { order },
  });
};

export const markOrderPaid = async (req, res) => {
  const order = await markOrderPaidService(req.params.id);

  res.status(200).json({
    success: true,
    message: "Payment marked as paid",
    data: { order },
  });
};
