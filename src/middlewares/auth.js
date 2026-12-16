import { AppError } from "../common/index.js";
import { verifyAccessToken } from "../common/token.js";
import User from "../models/User.js";

export const authenticate = async (req, res, next) => {
  const header = req.headers.authorization ?? "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return next(new AppError("Authentication required", 401));
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    return next(new AppError("Invalid or expired access token", 401));
  }

  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) {
    return next(new AppError("Authentication required", 401));
  }

  req.user = {
    id: user._id.toString(),
    first_name: user.first_name,
    last_name: user.last_name,
    email: user.email,
    phone_number: user.phone_number,
    role: user.role,
  };

  return next();
};

export const optionalAuthenticate = async (req, res, next) => {
  const header = req.headers.authorization ?? "";
  if (!header.trim()) return next();

  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) {
    return next(new AppError("Invalid or expired access token", 401));
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    return next(new AppError("Invalid or expired access token", 401));
  }

  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) {
    return next(new AppError("Authentication required", 401));
  }

  req.user = {
    id: user._id.toString(),
    first_name: user.first_name,
    last_name: user.last_name,
    email: user.email,
    phone_number: user.phone_number,
    role: user.role,
  };

  return next();
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }

    if (!roles.includes(req.user.role)) {
      return next(new AppError("You do not have permission to perform this action", 403));
    }

    return next();
  };
};
