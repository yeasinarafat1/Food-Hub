import mongoose from "mongoose";
import { AppError } from "../common/index.js";
import Session from "../models/Session.js";
import User from "../models/User.js";

const toManagedUser = (user) => ({
  id: user._id.toString(),
  first_name: user.first_name,
  last_name: user.last_name,
  email: user.email,
  phone_number: user.phone_number,
  role: user.role,
  isActive: user.isActive,
  createdAt: user.createdAt,
});

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const listUsers = async ({ page, limit, search, role, isActive }) => {
  const filter = {};

  if (role) filter.role = role;
  if (isActive !== undefined) filter.isActive = isActive;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ first_name: pattern }, { last_name: pattern }, { email: pattern }];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  return {
    users: users.map(toManagedUser),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const updateUser = async (actorId, targetId, changes) => {
  if (!mongoose.isValidObjectId(targetId)) {
    throw new AppError("User not found", 404);
  }

  if (String(actorId) === String(targetId)) {
    throw new AppError("You cannot change your own role or account status", 400);
  }

  const user = await User.findById(targetId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (changes.role !== undefined) user.role = changes.role;
  if (changes.isActive !== undefined) user.isActive = changes.isActive;
  await user.save();

  if (changes.isActive === false) {
    await Session.updateMany(
      { user: user._id, revokedAt: null },
      { revokedAt: new Date() },
    );
  }

  return toManagedUser(user);
};
