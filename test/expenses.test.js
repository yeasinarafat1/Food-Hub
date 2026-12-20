import assert from "node:assert/strict";
import { once } from "node:events";
import { after, before, beforeEach, test } from "node:test";
import bcrypt from "bcrypt";
import mongoose from "mongoose";

process.env.JWT_ACCESS_SECRET = "test-access-secret-for-expenses";
process.env.NODE_ENV = "test";

const TEST_DB_URI =
  process.env.MONGO_URI_TEST_EXPENSES || "mongodb://127.0.0.1:27017/foodhub_expenses_test";
const PASSWORD = "password123";

let app;
let server;
let baseUrl;
let User;
let Expense;

before(async () => {
  await mongoose.connect(TEST_DB_URI);
  await mongoose.connection.dropDatabase();

  const [userModule, expenseModule] = await Promise.all([
    import("../src/models/User.js"),
    import("../src/models/Expense.js"),
  ]);
  User = userModule.default;
  Expense = expenseModule.default;
  app = (await import("../src/app.js")).default;

  server = app.listen(0);
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Expense.deleteMany({})]);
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
  await User.create([
    {
      first_name: "Ada",
      last_name: "Admin",
      email: "admin.exp@example.com",
      phone_number: "+15550002001",
      passwordHash,
      role: "admin",
    },
    {
      first_name: "Mina",
      last_name: "Manager",
      email: "manager.exp@example.com",
      phone_number: "+15550002002",
      passwordHash,
      role: "manager",
    },
    {
      first_name: "Sam",
      last_name: "Staff",
      email: "staff.exp@example.com",
      phone_number: "+15550002003",
      passwordHash,
      role: "staff",
    },
  ]);
}

async function loginToken(email) {
  const response = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  assert.equal(response.status, 200);
  return (await response.json()).data.accessToken;
}

async function request(pathname, { method = "GET", token, body } = {}) {
  const headers = {};
  if (token) headers.authorization = `Bearer ${token}`;
  if (body !== undefined) headers["content-type"] = "application/json";
  return fetch(`${baseUrl}${pathname}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

test("expenses endpoints require manager or admin role", async () => {
  await seedUsers();
  const [managerToken, staffToken] = await Promise.all([
    loginToken("manager.exp@example.com"),
    loginToken("staff.exp@example.com"),
  ]);

  assert.equal((await request("/api/v1/expenses")).status, 401);
  assert.equal((await request("/api/v1/expenses", { token: staffToken })).status, 403);
  assert.equal(
    (
      await request("/api/v1/expenses", {
        method: "POST",
        token: staffToken,
        body: { title: "Gas", category: "utilities", amount: 5000 },
      })
    ).status,
    403,
  );
  assert.equal((await request("/api/v1/expenses", { token: managerToken })).status, 200);
});

test("manager/admin can create, list, filter, update, and delete expenses", async () => {
  await seedUsers();
  const token = await loginToken("manager.exp@example.com");

  const createRes = await request("/api/v1/expenses", {
    method: "POST",
    token,
    body: {
      title: "Organic Produce Delivery",
      category: "ingredients",
      amount: 64000,
      note: "Weekly farm order",
    },
  });
  assert.equal(createRes.status, 201);
  const created = (await createRes.json()).data.expense;
  assert.equal(created.title, "Organic Produce Delivery");
  assert.equal(created.amount, 64000);
  assert.equal(created.createdBy.name, "Mina Manager");

  await request("/api/v1/expenses", {
    method: "POST",
    token,
    body: { title: "Kitchen Electricity", category: "utilities", amount: 49550 },
  });

  // Backdated expense outside 7d range
  await Expense.create({
    title: "Old Oven Service",
    category: "equipment",
    amount: 22000,
    date: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000),
  });

  const list7d = await request("/api/v1/expenses?range=7d", { token });
  assert.equal(list7d.status, 200);
  const list7dData = (await list7d.json()).data;
  assert.equal(list7dData.expenses.length, 2);

  const filtered = await request(
    "/api/v1/expenses?range=30d&category=utilities&search=electricity",
    { token },
  );
  const filteredData = (await filtered.json()).data;
  assert.equal(filteredData.expenses.length, 1);
  assert.equal(filteredData.expenses[0].title, "Kitchen Electricity");

  const updateRes = await request(`/api/v1/expenses/${created.id}`, {
    method: "PATCH",
    token,
    body: { amount: 70000, note: "Added herbs" },
  });
  assert.equal(updateRes.status, 200);
  const updated = (await updateRes.json()).data.expense;
  assert.equal(updated.amount, 70000);
  assert.equal(updated.note, "Added herbs");

  const deleteRes = await request(`/api/v1/expenses/${created.id}`, {
    method: "DELETE",
    token,
  });
  assert.equal(deleteRes.status, 200);
  assert.equal((await deleteRes.json()).data.id, created.id);

  // Deleting again returns 404
  assert.equal(
    (await request(`/api/v1/expenses/${created.id}`, { method: "DELETE", token })).status,
    404,
  );
});

test("expense validation rejects invalid amount, future date, empty patch, and unknown ids", async () => {
  await seedUsers();
  const token = await loginToken("admin.exp@example.com");

  // Amount <= 0 or float or too large
  assert.equal(
    (
      await request("/api/v1/expenses", {
        method: "POST",
        token,
        body: { title: "Zero Cost", category: "other", amount: 0 },
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await request("/api/v1/expenses", {
        method: "POST",
        token,
        body: { title: "Float Cost", category: "other", amount: 12.5 },
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await request("/api/v1/expenses", {
        method: "POST",
        token,
        body: { title: "Huge Cost", category: "other", amount: 100000001 },
      })
    ).status,
    400,
  );

  // Future date
  const tomorrow = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  assert.equal(
    (
      await request("/api/v1/expenses", {
        method: "POST",
        token,
        body: { title: "Future Bill", category: "utilities", amount: 1000, date: tomorrow },
      })
    ).status,
    400,
  );

  // Empty PATCH
  const fakeId = new mongoose.Types.ObjectId().toString();
  assert.equal(
    (await request(`/api/v1/expenses/${fakeId}`, { method: "PATCH", token, body: {} })).status,
    400,
  );

  // Unknown valid ObjectId and invalid id -> 404
  assert.equal(
    (
      await request(`/api/v1/expenses/${fakeId}`, {
        method: "PATCH",
        token,
        body: { title: "Missing" },
      })
    ).status,
    404,
  );
  assert.equal(
    (await request("/api/v1/expenses/not-an-id", { method: "DELETE", token })).status,
    404,
  );
});
