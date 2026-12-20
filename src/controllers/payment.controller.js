import {
  getPaymentSummary as getPaymentSummaryService,
  listTransactions as listTransactionsService,
} from "../services/payment.service.js";

export const getPaymentSummary = async (req, res) => {
  const result = await getPaymentSummaryService(req.validatedQuery);

  res.status(200).json({
    success: true,
    data: result,
  });
};

export const listTransactions = async (req, res) => {
  const result = await listTransactionsService(req.validatedQuery);

  res.status(200).json({
    success: true,
    data: result,
  });
};
