import {
  getCustomer as getCustomerService,
  listCustomers as listCustomersService,
} from "../services/customer.service.js";

export const listCustomers = async (req, res) => {
  const result = await listCustomersService(req.validatedQuery);

  res.status(200).json({
    success: true,
    data: result,
  });
};

export const getCustomer = async (req, res) => {
  const result = await getCustomerService(req.params.id);

  res.status(200).json({
    success: true,
    data: result,
  });
};
