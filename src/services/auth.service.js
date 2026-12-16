import bcrypt from "bcrypt";
import { AppError } from "../common/index.js";
import { createRefreshToken, hashRefreshToken, signAccessToken } from "../common/token.js";
import { getAuthConfig } from "../config/auth.js";
import Session from "../models/Session.js";
import User from "../models/User.js";

const BCRYPT_ROUNDS = 12;
const DAY_IN_MS = 24 * 60 * 60 * 1000;

export const toPublicUser = (user) => ({
  id: user._id.toString(),
  first_name: user.first_name,
  last_name: user.last_name,
  email: user.email,
  phone_number: user.phone_number,
  role: user.role,
});

function sessionContext(context = {}) {
  return {
    userAgent: String(context.userAgent ?? "").slice(0, 300),
    ipAddress: String(context.ipAddress ?? "").slice(0, 64),
  };
}

async function issueSession(user, { remember = false, ...context }) {
  const config = getAuthConfig();
  const refreshToken = createRefreshToken();
  const days = remember ? config.refreshTokenDays : config.refreshTokenSessionDays;
  const expiresAt = new Date(Date.now() + days * DAY_IN_MS);

  await Session.create({
    user: user._id,
    tokenHash: hashRefreshToken(refreshToken),
    remember: Boolean(remember),
    expiresAt,
    ...sessionContext(context),
  });

  return {
    user: toPublicUser(user),
    accessToken: signAccessToken(user),
    refreshToken,
    refreshExpiresAt: expiresAt,
    remember: Boolean(remember),
  };
}

export const registerUser = async (data, context) => {
  const passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS);

  try {
    const user = await User.create({
      first_name: data.first_name,
      last_name: data.last_name,
      email: data.email,
      phone_number: data.phone_number,
      passwordHash,
      role: "customer",
    });

    return issueSession(user, { remember: true, ...context });
  } catch (error) {
    if (error?.code === 11000) {
      throw new AppError("An account with this email already exists", 409);
    }

    throw error;
  }
};

export const loginUser = async (data, context) => {
  const user = await User.findOne({ email: data.email }).select("+passwordHash");
  const passwordMatches = user
    ? await bcrypt.compare(data.password, user.passwordHash)
    : false;

  if (!passwordMatches) {
    throw new AppError("Invalid email or password", 401);
  }

  if (!user.isActive) {
    throw new AppError("Account is deactivated", 403);
  }

  return issueSession(user, { remember: Boolean(data.remember), ...context });
};

export const refreshSession = async (refreshToken, context) => {
  if (!refreshToken) {
    throw new AppError("Session is invalid or has expired", 401);
  }

  const session = await Session.findOne({ tokenHash: hashRefreshToken(refreshToken) });
  const now = new Date();

  if (!session || session.revokedAt || session.expiresAt <= now) {
    throw new AppError("Session is invalid or has expired", 401);
  }

  const user = await User.findById(session.user);
  if (!user || !user.isActive) {
    session.revokedAt = now;
    await session.save();
    throw new AppError("Session is invalid or has expired", 401);
  }

  const nextToken = createRefreshToken();
  session.tokenHash = hashRefreshToken(nextToken);
  Object.assign(session, sessionContext(context));
  await session.save();

  return {
    user: toPublicUser(user),
    accessToken: signAccessToken(user),
    refreshToken: nextToken,
    refreshExpiresAt: session.expiresAt,
    remember: session.remember,
  };
};

export const logoutSession = async (refreshToken) => {
  if (!refreshToken) return;

  await Session.updateOne(
    { tokenHash: hashRefreshToken(refreshToken), revokedAt: null },
    { revokedAt: new Date() },
  );
};
