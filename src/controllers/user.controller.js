import {
  listUsers as listUsersService,
  updateUser as updateUserService,
} from "../services/user.service.js";

export const listUsers = async (req, res) => {
  const query = req.validatedQuery;
  const result = await listUsersService({
    ...query,
    isActive: query.isActive === undefined ? undefined : query.isActive === "true",
  });

  res.status(200).json({
    success: true,
    data: result,
  });
};

export const updateUser = async (req, res) => {
  const user = await updateUserService(req.user.id, req.params.id, req.body);

  res.status(200).json({
    success: true,
    message: "User updated successfully",
    data: { user },
  });
};
