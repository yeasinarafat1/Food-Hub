import dotenv from "dotenv";

dotenv.config();

const DEFAULT_ACCESS_TTL = "15m";
const DEFAULT_REFRESH_DAYS = 30;
const DEFAULT_SESSION_REFRESH_DAYS = 1;
const REFRESH_COOKIE_NAME = "fh_refresh";
const REFRESH_COOKIE_PATH = "/api/v1/auth";

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export const getAccessSecret = () => {
  const secret = process.env.JWT_ACCESS_SECRET;

  if (!secret) {
    throw new Error("JWT_ACCESS_SECRET is required");
  }

  return secret;
};

export const getCookieConfig = () => ({
  name: REFRESH_COOKIE_NAME,
  path: REFRESH_COOKIE_PATH,
  secure: process.env.NODE_ENV === "production",
});

export const getAuthConfig = () => ({
  accessSecret: getAccessSecret(),
  accessTokenTtl: process.env.JWT_ACCESS_TTL || DEFAULT_ACCESS_TTL,
  refreshTokenDays: parsePositiveInt(process.env.REFRESH_TOKEN_DAYS, DEFAULT_REFRESH_DAYS),
  refreshTokenSessionDays: parsePositiveInt(
    process.env.REFRESH_TOKEN_SESSION_DAYS,
    DEFAULT_SESSION_REFRESH_DAYS,
  ),
  ...getCookieConfig(),
});
