import {
  createExpense as createExpenseService,
  deleteExpense as deleteExpenseService,
  listExpenses as listExpensesService,
  updateExpense as updateExpenseService,
} from "../services/expense.service.js";

export const listExpenses = async (req, res) => {
  const result = await listExpensesService(req.validatedQuery);

  res.status(200).json({
    success: true,
    data: result,
  });
};

export const createExpense = async (req, res) => {
  const expense = await createExpenseService(req.body, req.user?.id);

  res.status(201).json({
    success: true,
    message: "Expense created successfully",
    data: { expense },
  });
};

export const updateExpense = async (req, res) => {
  const expense = await updateExpenseService(req.params.id, req.body);

  res.status(200).json({
    success: true,
    message: "Expense updated successfully",
    data: { expense },
  });
};

export const deleteExpense = async (req, res) => {
  const result = await deleteExpenseService(req.params.id);

  res.status(200).json({
    success: true,
    message: "Expense deleted successfully",
    data: result,
  });
};
