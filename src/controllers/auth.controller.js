import { getCookieConfig } from "../config/auth.js";
import {
  loginUser,
  logoutSession,
  refreshSession,
  registerUser,
} from "../services/auth.service.js";

const requestContext = (req) => ({
  userAgent: req.headers["user-agent"] ?? "",
  ipAddress: req.ip ?? "",
});

const cookieOptions = () => {
  const cookie = getCookieConfig();

  return {
    httpOnly: true,
    sameSite: "lax",
    secure: cookie.secure,
    path: cookie.path,
  };
};

const setRefreshCookie = (res, token, remember, expiresAt) => {
  const cookie = getCookieConfig();
  const options = cookieOptions();

  if (remember) {
    options.expires = expiresAt;
  }

  res.cookie(cookie.name, token, options);
};

const clearRefreshCookie = (res) => {
  res.clearCookie(getCookieConfig().name, cookieOptions());
};

const sendSession = (res, statusCode, message, result) => {
  setRefreshCookie(res, result.refreshToken, result.remember, result.refreshExpiresAt);

  res.status(statusCode).json({
    success: true,
    message,
    data: {
      user: result.user,
      accessToken: result.accessToken,
    },
  });
};

export const register = async (req, res) => {
  const result = await registerUser(req.body, requestContext(req));

  sendSession(res, 201, "Registration successful", result);
};

export const login = async (req, res) => {
  const result = await loginUser(req.body, requestContext(req));

  sendSession(res, 200, "Login successful", result);
};

export const refresh = async (req, res) => {
  const cookie = getCookieConfig();
  const token = req.cookies?.[cookie.name];
  const result = await refreshSession(token, requestContext(req));

  sendSession(res, 200, "Session refreshed", result);
};

export const logout = async (req, res) => {
  const cookie = getCookieConfig();

  await logoutSession(req.cookies?.[cookie.name]);
  clearRefreshCookie(res);

  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};

export const me = async (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
};
