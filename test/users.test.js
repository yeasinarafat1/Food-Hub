import assert from "node:assert/strict";
import { once } from "node:events";
import { after, before, beforeEach, test } from "node:test";
import bcrypt from "bcrypt";
import mongoose from "mongoose";

process.env.JWT_ACCESS_SECRET = "test-access-secret-for-users-api";
process.env.NODE_ENV = "test";

const TEST_DB_URI =
  process.env.MONGO_URI_TEST_USERS || "mongodb://127.0.0.1:27017/foodhub_users_test";

const PASSWORD = "password123";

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

async function seedUsers() {
  const passwordHash = await bcrypt.hash(PASSWORD, 4);
  const [admin, manager, customer] = await User.create([
    {
      first_name: "Ada",
      last_name: "Admin",
      email: "admin.seed@example.com",
      phone_number: "+15550001111",
      passwordHash,
      role: "admin",
    },
    {
      first_name: "Mona",
      last_name: "Manager",
      email: "manager.seed@example.com",
      phone_number: "+15550002222",
      passwordHash,
      role: "manager",
    },
    {
      first_name: "Cara",
      last_name: "Customer",
      email: "customer.seed@example.com",
      phone_number: "+15550003333",
      passwordHash,
      role: "customer",
    },
  ]);

  return { admin, manager, customer };
}

async function loginToken(email) {
  const response = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  return { token: body.data.accessToken, response };
}

async function request(path, { method = "GET", token, body, cookie } = {}) {
  const headers = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (token) headers.authorization = `Bearer ${token}`;
  if (cookie) headers.cookie = cookie;

  return fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

test("user management routes are admin-only", async () => {
  await seedUsers();
  const { token: managerToken } = await loginToken("manager.seed@example.com");
  const { token: customerToken } = await loginToken("customer.seed@example.com");

  assert.equal((await request("/api/v1/users")).status, 401);
  assert.equal((await request("/api/v1/users", { token: managerToken })).status, 403);
  assert.equal((await request("/api/v1/users", { token: customerToken })).status, 403);
});

test("admin lists users with pagination, search and filters without password hashes", async () => {
  await seedUsers();
  const { token } = await loginToken("admin.seed@example.com");

  const page = await request("/api/v1/users?limit=2", { token });
  assert.equal(page.status, 200);
  const pageBody = await page.json();
  assert.equal(pageBody.data.users.length, 2);
  assert.equal(pageBody.data.pagination.page, 1);
  assert.equal(pageBody.data.pagination.limit, 2);
  assert.equal(pageBody.data.pagination.total, 3);
  assert.equal(pageBody.data.pagination.totalPages, 2);
  assert.equal(pageBody.data.users[0].passwordHash, undefined);

  const search = await request("/api/v1/users?search=customer", { token });
  const searchBody = await search.json();
  assert.equal(searchBody.data.users.length, 1);
  assert.equal(searchBody.data.users[0].email, "customer.seed@example.com");

  const byRole = await request("/api/v1/users?role=manager", { token });
  const roleBody = await byRole.json();
  assert.equal(roleBody.data.users.length, 1);
  assert.equal(roleBody.data.users[0].role, "manager");

  const inactive = await request("/api/v1/users?isActive=false", { token });
  assert.equal((await inactive.json()).data.users.length, 0);
});

test("admin changes roles and deactivation revokes the target's sessions", async () => {
  const { customer } = await seedUsers();
  const { token } = await loginToken("admin.seed@example.com");
  const { response: customerLogin } = await loginToken("customer.seed@example.com");
  const customerCookie = (customerLogin.headers.getSetCookie?.() ?? [])
    .find((value) => value.startsWith("fh_refresh="))
    .split(";")[0];

  const roleChange = await request(`/api/v1/users/${customer._id}`, {
    method: "PATCH",
    token,
    body: { role: "staff" },
  });
  assert.equal(roleChange.status, 200);
  const roleBody = await roleChange.json();
  assert.equal(roleBody.data.user.role, "staff");
  assert.equal(roleBody.data.user.passwordHash, undefined);

  const deactivate = await request(`/api/v1/users/${customer._id}`, {
    method: "PATCH",
    token,
    body: { isActive: false },
  });
  assert.equal(deactivate.status, 200);
  assert.equal((await deactivate.json()).data.user.isActive, false);

  const refreshAfterDeactivation = await request("/api/v1/auth/refresh", {
    method: "POST",
    cookie: customerCookie,
  });
  assert.equal(refreshAfterDeactivation.status, 401);

  const loginAfterDeactivation = await request("/api/v1/auth/login", {
    method: "POST",
    body: { email: "customer.seed@example.com", password: PASSWORD },
  });
  assert.equal(loginAfterDeactivation.status, 403);
});

test("user updates validate input and block self role or status changes", async () => {
  const { admin } = await seedUsers();
  const { token } = await loginToken("admin.seed@example.com");

  const selfRole = await request(`/api/v1/users/${admin._id}`, {
    method: "PATCH",
    token,
    body: { role: "customer" },
  });
  assert.equal(selfRole.status, 400);

  const selfStatus = await request(`/api/v1/users/${admin._id}`, {
    method: "PATCH",
    token,
    body: { isActive: false },
  });
  assert.equal(selfStatus.status, 400);

  const empty = await request(`/api/v1/users/${admin._id}`, {
    method: "PATCH",
    token,
    body: {},
  });
  assert.equal(empty.status, 400);

  const invalidRole = await request(`/api/v1/users/${new mongoose.Types.ObjectId()}`, {
    method: "PATCH",
    token,
    body: { role: "owner" },
  });
  assert.equal(invalidRole.status, 400);

  const missing = await request(`/api/v1/users/${new mongoose.Types.ObjectId()}`, {
    method: "PATCH",
    token,
    body: { role: "staff" },
  });
  assert.equal(missing.status, 404);

  const badId = await request("/api/v1/users/not-an-id", {
    method: "PATCH",
    token,
    body: { role: "staff" },
  });
  assert.equal(badId.status, 404);
});
