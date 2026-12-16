import {
  createTable as createTableService,
  listTables as listTablesService,
  updateTableStatus as updateTableStatusService,
} from "../services/table.service.js";

export const listTables = async (req, res) => {
  const result = await listTablesService(req.validatedQuery);

  res.status(200).json({ success: true, data: result });
};

export const createTable = async (req, res) => {
  const table = await createTableService(req.body);

  res.status(201).json({
    success: true,
    message: "Table created successfully",
    data: { table },
  });
};

export const updateTableStatus = async (req, res) => {
  const table = await updateTableStatusService(req.params.id, req.body.status);

  res.status(200).json({
    success: true,
    message: "Table status updated",
    data: { table },
  });
};
