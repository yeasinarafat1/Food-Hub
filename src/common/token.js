import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { getAuthConfig } from "../config/auth.js";

export const signAccessToken = (user) => {
  const { accessSecret, accessTokenTtl } = getAuthConfig();

  return jwt.sign({ sub: user._id.toString(), role: user.role }, accessSecret, {
    expiresIn: accessTokenTtl,
  });
};

export const verifyAccessToken = (token) => {
  const { accessSecret } = getAuthConfig();

  return jwt.verify(token, accessSecret);
};

export const createRefreshToken = () => crypto.randomBytes(32).toString("hex");

export const hashRefreshToken = (token) => crypto.createHash("sha256").update(token).digest("hex");
