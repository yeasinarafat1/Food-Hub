import assert from "node:assert/strict";
import { once } from "node:events";
import { after, before, beforeEach, test } from "node:test";
import bcrypt from "bcrypt";
import mongoose from "mongoose";

process.env.JWT_ACCESS_SECRET = "test-access-secret-for-stocks";
process.env.NODE_ENV = "test";

const TEST_DB_URI =
  process.env.MONGO_URI_TEST_STOCKS || "mongodb://127.0.0.1:27017/foodhub_stocks_test";
const PASSWORD = "password123";

let app;
let server;
let baseUrl;
let User;
let Ingredient;
let Stock;

before(async () => {
  await mongoose.connect(TEST_DB_URI);
  await mongoose.connection.dropDatabase();

  const [userModule, ingredientModule, stockModule] = await Promise.all([
    import("../src/models/User.js"),
    import("../src/models/Ingredient.js"),
    import("../src/models/Stock.js"),
  ]);
  User = userModule.default;
  Ingredient = ingredientModule.default;
  Stock = stockModule.default;
  app = (await import("../src/app.js")).default;

  server = app.listen(0);
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Ingredient.deleteMany({}), Stock.deleteMany({})]);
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
      email: "admin.stock@example.com",
      phone_number: "+15550003001",
      passwordHash,
      role: "admin",
    },
    {
      first_name: "Mina",
      last_name: "Manager",
      email: "manager.stock@example.com",
      phone_number: "+15550003002",
      passwordHash,
      role: "manager",
    },
    {
      first_name: "Sam",
      last_name: "Staff",
      email: "staff.stock@example.com",
      phone_number: "+15550003003",
      passwordHash,
      role: "staff",
    },
    {
      first_name: "Cara",
      last_name: "Customer",
      email: "customer.stock@example.com",
      phone_number: "+15550003004",
      passwordHash,
      role: "customer",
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

test("ingredients and stocks enforce manager/admin roles while alerts allow staff", async () => {
  await seedUsers();
  const [adminToken, managerToken, staffToken, customerToken] = await Promise.all([
    loginToken("admin.stock@example.com"),
    loginToken("manager.stock@example.com"),
    loginToken("staff.stock@example.com"),
    loginToken("customer.stock@example.com"),
  ]);

  assert.equal((await request("/api/v1/stocks/alerts")).status, 401);
  assert.equal((await request("/api/v1/stocks/alerts", { token: customerToken })).status, 403);
  assert.equal((await request("/api/v1/stocks/alerts", { token: staffToken })).status, 200);

  assert.equal((await request("/api/v1/ingredients", { token: staffToken })).status, 403);
  assert.equal((await request("/api/v1/stocks", { token: staffToken })).status, 403);
  assert.equal((await request("/api/v1/ingredients", { token: managerToken })).status, 200);
  assert.equal((await request("/api/v1/stocks", { token: adminToken })).status, 200);
});

test("manager/admin manage ingredient catalog and link stock records to selected ingredients", async () => {
  await seedUsers();
  const token = await loginToken("manager.stock@example.com");

  // Create ingredients
  const riceRes = await request("/api/v1/ingredients", {
    method: "POST",
    token,
    body: { name: "Basmati Rice", unit: "kg" },
  });
  assert.equal(riceRes.status, 201);
  const rice = (await riceRes.json()).data.ingredient;
  assert.equal(rice.hasStock, false);

  // Duplicate ingredient name -> 409
  const dupIng = await request("/api/v1/ingredients", {
    method: "POST",
    token,
    body: { name: "basmati rice", unit: "kg" },
  });
  assert.equal(dupIng.status, 409);

  const basilRes = await request("/api/v1/ingredients", {
    method: "POST",
    token,
    body: { name: "Fresh Basil", unit: "kg" },
  });
  const basil = (await basilRes.json()).data.ingredient;

  // Add stock for selected ingredient
  const stockRes = await request("/api/v1/stocks", {
    method: "POST",
    token,
    body: { ingredientId: rice.id, quantity: 12, lowStockThreshold: 5 },
  });
  assert.equal(stockRes.status, 201);
  const riceStock = (await stockRes.json()).data.item;
  assert.equal(riceStock.status, "ok");
  assert.equal(riceStock.ingredient.name, "Basmati Rice");
  assert.equal(riceStock.updatedBy.name, "Mina Manager");

  // Duplicate stock for same ingredient -> 409
  const dupStock = await request("/api/v1/stocks", {
    method: "POST",
    token,
    body: { ingredientId: rice.id, quantity: 3, lowStockThreshold: 2 },
  });
  assert.equal(dupStock.status, 409);

  // Unstocked filter only returns Fresh Basil
  const unstockedRes = await request("/api/v1/ingredients?unstocked=true&isActive=true", { token });
  const unstocked = (await unstockedRes.json()).data.ingredients;
  assert.equal(unstocked.length, 1);
  assert.equal(unstocked[0].id, basil.id);

  // Deleting an ingredient with a stock record is blocked with 409
  const blockedDelete = await request(`/api/v1/ingredients/${rice.id}`, {
    method: "DELETE",
    token,
  });
  assert.equal(blockedDelete.status, 409);

  // Deleting an unstocked ingredient succeeds
  const okDelete = await request(`/api/v1/ingredients/${basil.id}`, {
    method: "DELETE",
    token,
  });
  assert.equal(okDelete.status, 200);
});

test("stock adjustments, status filters, summary counts, and dashboard alerts work together", async () => {
  await seedUsers();
  const adminToken = await loginToken("admin.stock@example.com");
  const staffToken = await loginToken("staff.stock@example.com");

  const [cream, cheese, oil, inactiveIng] = await Ingredient.create([
    { name: "Heavy Cream", unit: "L", isActive: true },
    { name: "Parmesan Cheese", unit: "kg", isActive: true },
    { name: "Olive Oil", unit: "L", isActive: true },
    { name: "Old Spice", unit: "g", isActive: false },
  ]);

  const [creamStock, cheeseStock] = await Stock.create([
    { ingredient: cream._id, quantity: 3, lowStockThreshold: 5 },
    { ingredient: cheese._id, quantity: 0, lowStockThreshold: 2 },
    { ingredient: oil._id, quantity: 14, lowStockThreshold: 4 },
    { ingredient: inactiveIng._id, quantity: 0, lowStockThreshold: 3 },
  ]);

  // Dashboard alerts skip inactive ingredients and sort out-of-stock first
  const alertsRes = await request("/api/v1/stocks/alerts", { token: staffToken });
  assert.equal(alertsRes.status, 200);
  const alerts = (await alertsRes.json()).data;
  assert.deepEqual(alerts.counts, { low: 1, out: 1, total: 2 });
  assert.deepEqual(
    alerts.items.map((item) => [item.ingredient.name, item.status]),
    [
      ["Parmesan Cheese", "out"],
      ["Heavy Cream", "low"],
    ],
  );

  // Adjust stock: deduct below 0 rejected
  const overDeduct = await request(`/api/v1/stocks/${creamStock._id}/adjust`, {
    method: "PATCH",
    token: adminToken,
    body: { mode: "deduct", quantity: 10 },
  });
  assert.equal(overDeduct.status, 400);

  // Restock cheese via add
  const restockedRes = await request(`/api/v1/stocks/${cheeseStock._id}/adjust`, {
    method: "PATCH",
    token: adminToken,
    body: { mode: "add", quantity: 5 },
  });
  assert.equal(restockedRes.status, 200);
  const restocked = (await restockedRes.json()).data.item;
  assert.equal(restocked.quantity, 5);
  assert.equal(restocked.status, "ok");

  // List stocks with status filter and summary
  const lowList = await request("/api/v1/stocks?status=low", { token: adminToken });
  assert.equal(lowList.status, 200);
  const lowData = (await lowList.json()).data;
  assert.equal(lowData.items.length, 1);
  assert.equal(lowData.items[0].ingredient.name, "Heavy Cream");
  assert.equal(lowData.summary.total, 4);
  assert.equal(lowData.summary.lowStock, 1);
  assert.equal(lowData.summary.outOfStock, 1);
  assert.equal(lowData.summary.inStock, 2);

  // Delete stock record
  const delRes = await request(`/api/v1/stocks/${creamStock._id}`, {
    method: "DELETE",
    token: adminToken,
  });
  assert.equal(delRes.status, 200);
  assert.equal(
    (await request(`/api/v1/stocks/${creamStock._id}`, { method: "DELETE", token: adminToken }))
      .status,
    404,
  );
});
