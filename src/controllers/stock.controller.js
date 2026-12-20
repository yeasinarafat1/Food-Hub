import {
  adjustStock as adjustStockService,
  createStock as createStockService,
  deleteStock as deleteStockService,
  listLowStockAlerts as listLowStockAlertsService,
  listStocks as listStocksService,
  updateStock as updateStockService,
} from "../services/stock.service.js";

export const listLowStockAlerts = async (req, res) => {
  const result = await listLowStockAlertsService();

  res.status(200).json({
    success: true,
    data: result,
  });
};

export const listStocks = async (req, res) => {
  const result = await listStocksService(req.validatedQuery);

  res.status(200).json({
    success: true,
    data: result,
  });
};

export const createStock = async (req, res) => {
  const item = await createStockService(req.body, req.user?.id);

  res.status(201).json({
    success: true,
    message: "Stock record created successfully",
    data: { item },
  });
};

export const updateStock = async (req, res) => {
  const item = await updateStockService(req.params.id, req.body, req.user?.id);

  res.status(200).json({
    success: true,
    message: "Stock record updated successfully",
    data: { item },
  });
};

export const adjustStock = async (req, res) => {
  const item = await adjustStockService(req.params.id, req.body, req.user?.id);

  res.status(200).json({
    success: true,
    message: "Stock quantity updated successfully",
    data: { item },
  });
};

export const deleteStock = async (req, res) => {
  const result = await deleteStockService(req.params.id);

  res.status(200).json({
    success: true,
    message: "Stock record deleted successfully",
    data: result,
  });
};
