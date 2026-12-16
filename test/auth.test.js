import assert from "node:assert/strict";
import { once } from "node:events";
import { after, before, beforeEach, test } from "node:test";
import mongoose from "mongoose";

process.env.JWT_ACCESS_SECRET = "test-access-secret-for-auth-integration";
process.env.NODE_ENV = "test";

const TEST_DB_URI =
  process.env.MONGO_URI_TEST || "mongodb://127.0.0.1:27017/foodhub_auth_test";

const REGISTER_PAYLOAD = {
  first_name: "Test",
  last_name: "Customer",
  email: "test.customer@example.com",
  phone_number: "+1 (555) 234-8910",
  password: "password123",
};

let app;
let server;
let baseUrl;
let User;
let Session;

before(async () => {
  await mongoose.connect(TEST_DB_URI);
  await mongoose.connection.dropDatabase();

  const [userModule, sessionModule] = await Promise.all([
    import("../src/models/User.js"),
    import("../src/models/Session.js"),
  ]);
  User = userModule.default;
  Session = sessionModule.default;
  app = (await import("../src/app.js")).default;

  server = app.listen(0);
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(async () => {
  await User.deleteMany({});
  await Session.deleteMany({});
});

after(async () => {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }

  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});

async function post(path, body, { token, cookie } = {}) {
  const headers = { "content-type": "application/json" };
  if (token) headers.authorization = `Bearer ${token}`;
  if (cookie) headers.cookie = cookie;

  return fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function getRefreshCookie(response) {
  const cookies = response.headers.getSetCookie?.() ?? [];
  return cookies.find((value) => value.startsWith("fh_refresh=")) ?? "";
}

function cookiePair(setCookie) {
  return setCookie.split(";")[0];
}

async function registerUser(overrides = {}) {
  return post("/api/v1/auth/register", { ...REGISTER_PAYLOAD, ...overrides });
}

test("register creates a customer, hashes the password and sets an httpOnly cookie", async () => {
  const response = await registerUser();
  assert.equal(response.status, 201);

  const body = await response.json();
  assert.equal(body.success, true);
  assert.equal(body.message, "Registration successful");
  assert.equal(body.data.user.email, REGISTER_PAYLOAD.email);
  assert.equal(body.data.user.role, "customer");
  assert.equal(body.data.user.phone_number, "+15552348910");
  assert.equal(body.data.user.passwordHash, undefined);
  assert.ok(body.data.accessToken);

  const setCookie = getRefreshCookie(response);
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /Path=\/api\/v1\/auth/i);
  assert.match(setCookie, /SameSite=Lax/i);

  const saved = await User.findOne({ email: REGISTER_PAYLOAD.email }).select("+passwordHash");
  assert.ok(saved.passwordHash.startsWith("$2"));
  assert.notEqual(saved.passwordHash, REGISTER_PAYLOAD.password);

  const sessions = await Session.find({ user: saved._id });
  assert.equal(sessions.length, 1);
  const rawToken = cookiePair(setCookie).split("=")[1];
  assert.notEqual(sessions[0].tokenHash, rawToken);
  assert.equal(sessions[0].remember, true);
});

test("register rejects duplicate email and weak password", async () => {
  assert.equal((await registerUser()).status, 201);
  assert.equal((await registerUser()).status, 409);

  const weak = await registerUser({ email: "weak@example.com", password: "short" });
  assert.equal(weak.status, 400);
  const weakBody = await weak.json();
  assert.equal(weakBody.message, "Request validation failed");
});

test("login rejects wrong password and unknown email with the same generic error", async () => {
  await registerUser();

  const wrongPassword = await post("/api/v1/auth/login", {
    email: REGISTER_PAYLOAD.email,
    password: "wrong-password",
  });
  assert.equal(wrongPassword.status, 401);
  assert.equal((await wrongPassword.json()).message, "Invalid email or password");

  const unknownEmail = await post("/api/v1/auth/login", {
    email: "nobody@example.com",
    password: REGISTER_PAYLOAD.password,
  });
  assert.equal(unknownEmail.status, 401);
  assert.equal((await unknownEmail.json()).message, "Invalid email or password");
});

test("remembered login sets a persistent cookie, /me needs a bearer token and refresh rotates", async () => {
  await registerUser();

  const login = await post("/api/v1/auth/login", {
    email: REGISTER_PAYLOAD.email,
    password: REGISTER_PAYLOAD.password,
    remember: true,
  });
  assert.equal(login.status, 200);
  const loginBody = await login.json();
  assert.equal(loginBody.data.user.email, REGISTER_PAYLOAD.email);

  const loginSetCookie = getRefreshCookie(login);
  assert.match(loginSetCookie, /Expires=/i);
  const cookie = cookiePair(loginSetCookie);

  const me = await fetch(`${baseUrl}/api/v1/auth/me`, {
    headers: { authorization: `Bearer ${loginBody.data.accessToken}` },
  });
  assert.equal(me.status, 200);
  assert.equal((await me.json()).data.user.email, REGISTER_PAYLOAD.email);

  const withoutToken = await fetch(`${baseUrl}/api/v1/auth/me`);
  assert.equal(withoutToken.status, 401);

  const refresh = await post("/api/v1/auth/refresh", undefined, { cookie });
  assert.equal(refresh.status, 200);
  const refreshBody = await refresh.json();
  assert.ok(refreshBody.data.accessToken);

  const rotatedCookie = cookiePair(getRefreshCookie(refresh));
  assert.notEqual(rotatedCookie, cookie);

  const reused = await post("/api/v1/auth/refresh", undefined, { cookie });
  assert.equal(reused.status, 401);

  const withRotatedCookie = await post("/api/v1/auth/refresh", undefined, {
    cookie: rotatedCookie,
  });
  assert.equal(withRotatedCookie.status, 200);
});

test("logout revokes the session, clears the cookie and uses a session cookie without remember", async () => {
  await registerUser();

  const login = await post("/api/v1/auth/login", {
    email: REGISTER_PAYLOAD.email,
    password: REGISTER_PAYLOAD.password,
  });
  assert.equal(login.status, 200);

  const setCookie = getRefreshCookie(login);
  assert.doesNotMatch(setCookie, /Expires=/i);
  const cookie = cookiePair(setCookie);

  const logout = await post("/api/v1/auth/logout", undefined, { cookie });
  assert.equal(logout.status, 200);
  assert.match(getRefreshCookie(logout), /^fh_refresh=;|fh_refresh=;/);

  const refreshAfterLogout = await post("/api/v1/auth/refresh", undefined, { cookie });
  assert.equal(refreshAfterLogout.status, 401);
});

test("authorize allows only the listed roles", async () => {
  const { authorize } = await import("../src/middlewares/auth.js");

  const run = (roles, user) =>
    new Promise((resolve) => {
      authorize(...roles)({ user }, {}, (error) => resolve(error ?? null));
    });

  assert.equal((await run(["admin"], undefined))?.statusCode, 401);
  assert.equal((await run(["admin"], { role: "customer" }))?.statusCode, 403);
  assert.equal(await run(["admin"], { role: "admin" }), null);
});

test("deactivated users cannot log in or refresh", async () => {
  await registerUser();

  const login = await post("/api/v1/auth/login", {
    email: REGISTER_PAYLOAD.email,
    password: REGISTER_PAYLOAD.password,
  });
  assert.equal(login.status, 200);
  const cookie = cookiePair(getRefreshCookie(login));

  await User.updateOne({ email: REGISTER_PAYLOAD.email }, { isActive: false });

  const blockedLogin = await post("/api/v1/auth/login", {
    email: REGISTER_PAYLOAD.email,
    password: REGISTER_PAYLOAD.password,
  });
  assert.equal(blockedLogin.status, 403);
  assert.equal((await blockedLogin.json()).message, "Account is deactivated");

  const blockedRefresh = await post("/api/v1/auth/refresh", undefined, { cookie });
  assert.equal(blockedRefresh.status, 401);
});
