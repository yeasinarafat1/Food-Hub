import assert from "node:assert/strict";
import { once } from "node:events";
import { after, before, beforeEach, test } from "node:test";
import bcrypt from "bcrypt";
import mongoose from "mongoose";

process.env.JWT_ACCESS_SECRET = "test-access-secret-for-payments";
process.env.NODE_ENV = "test";
process.env.FAKE_PAYMENT_DELAY_MS = "0";

const TEST_DB_URI =
  process.env.MONGO_URI_TEST_PAYMENTS || "mongodb://127.0.0.1:27017/foodhub_payments_test";
const PASSWORD = "password123";

let app;
let server;
let baseUrl;
let User;
let Order;
let Expense;

before(async () => {
  await mongoose.connect(TEST_DB_URI);
  await mongoose.connection.dropDatabase();

  const [userModule, orderModule, expenseModule] = await Promise.all([
    import("../src/models/User.js"),
    import("../src/models/Order.js"),
    import("../src/models/Expense.js"),
  ]);
  User = userModule.default;
  Order = orderModule.default;
  Expense = expenseModule.default;
  app = (await import("../src/app.js")).default;

  server = app.listen(0);
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Order.deleteMany({}), Expense.deleteMany({})]);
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
      email: "admin.pay@example.com",
      phone_number: "+15550001001",
      passwordHash,
      role: "admin",
    },
    {
      first_name: "Mina",
      last_name: "Manager",
      email: "manager.pay@example.com",
      phone_number: "+15550001002",
      passwordHash,
      role: "manager",
    },
    {
      first_name: "Sam",
      last_name: "Staff",
      email: "staff.pay@example.com",
      phone_number: "+15550001003",
      passwordHash,
      role: "staff",
    },
    {
      first_name: "Cara",
      last_name: "Customer",
      email: "customer.pay@example.com",
      phone_number: "+15550001004",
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

async function request(pathname, { token } = {}) {
  const headers = token ? { authorization: `Bearer ${token}` } : {};
  return fetch(`${baseUrl}${pathname}`, { headers });
}

let orderSeq = 0;

async function makeOrder({
  customerName = "Test Diner",
  status = "completed",
  method = "card",
  paymentStatus = "paid",
  transactionId = "",
  total = 2000,
  daysAgo = 0,
} = {}) {
  orderSeq += 1;
  const order = await Order.create({
    orderNumber: `ORD-PAY-${String(orderSeq).padStart(4, "0")}`,
    customerName,
    customerPhone: "+15551230000",
    type: "delivery",
    deliveryAddress: { street: "1 Main St", city: "Portland" },
    items: [{ name: "Dish", unitPrice: total, quantity: 1 }],
    subtotal: total,
    taxAmount: 0,
    serviceCharge: 0,
    deliveryFee: 0,
    discountAmount: 0,
    total,
    payment: {
      method,
      status: paymentStatus,
      transactionId,
      paidAt: paymentStatus === "paid" ? new Date() : null,
      refundedAt: paymentStatus === "refunded" ? new Date() : null,
    },
    status,
  });

  if (daysAgo > 0) {
    const createdAt = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
    await Order.collection.updateOne({ _id: order._id }, { $set: { createdAt } });
  }

  return order;
}

test("payments endpoints require manager or admin role", async () => {
  await seedUsers();
  const [adminToken, managerToken, staffToken, customerToken] = await Promise.all([
    loginToken("admin.pay@example.com"),
    loginToken("manager.pay@example.com"),
    loginToken("staff.pay@example.com"),
    loginToken("customer.pay@example.com"),
  ]);

  assert.equal((await request("/api/v1/payments/summary")).status, 401);
  assert.equal((await request("/api/v1/payments/summary", { token: customerToken })).status, 403);
  assert.equal((await request("/api/v1/payments/summary", { token: staffToken })).status, 403);
  assert.equal((await request("/api/v1/payments/transactions", { token: staffToken })).status, 403);
  assert.equal((await request("/api/v1/payments/summary", { token: managerToken })).status, 200);
  assert.equal((await request("/api/v1/payments/summary", { token: adminToken })).status, 200);
});

test("payment summary excludes cancelled/pending/refunded from revenue and computes net and method shares", async () => {
  await seedUsers();
  const token = await loginToken("manager.pay@example.com");

  await makeOrder({ total: 6000, method: "card", paymentStatus: "paid", status: "completed" });
  await makeOrder({ total: 3000, method: "online", paymentStatus: "paid", status: "preparing" });
  await makeOrder({ total: 1000, method: "cash", paymentStatus: "paid", status: "completed" });
  await makeOrder({ total: 5000, method: "cash", paymentStatus: "pending", status: "pending" });
  await makeOrder({ total: 4000, method: "card", paymentStatus: "refunded", status: "cancelled" });
  await makeOrder({ total: 9000, method: "card", paymentStatus: "paid", status: "cancelled" });
  // Outside 7d range
  await makeOrder({ total: 8000, method: "card", paymentStatus: "paid", daysAgo: 15 });

  await Expense.create([
    { title: "Fresh Greens", category: "ingredients", amount: 2500, date: new Date() },
    {
      title: "Old Repair",
      category: "equipment",
      amount: 9900,
      date: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
    },
  ]);

  const response = await request("/api/v1/payments/summary?range=7d", { token });
  assert.equal(response.status, 200);
  const { data } = await response.json();

  assert.equal(data.range, "7d");
  assert.equal(data.revenue, 10000);
  assert.equal(data.expenses, 2500);
  assert.equal(data.net, 7500);
  assert.deepEqual(data.counts, { paid: 3, pending: 1, refunded: 1 });
  assert.deepEqual(data.methods, [
    { method: "card", amount: 6000, share: 60 },
    { method: "online", amount: 3000, share: 30 },
    { method: "cash", amount: 1000, share: 10 },
  ]);

  // 30d includes the 15-day-old order and expense
  const monthRes = await request("/api/v1/payments/summary?range=30d", { token });
  const monthData = (await monthRes.json()).data;
  assert.equal(monthData.revenue, 18000);
  assert.equal(monthData.expenses, 12400);
  assert.equal(monthData.net, 5600);
});

test("payment summary handles empty range with zero shares", async () => {
  await seedUsers();
  const token = await loginToken("admin.pay@example.com");

  const response = await request("/api/v1/payments/summary?range=today", { token });
  assert.equal(response.status, 200);
  const { data } = await response.json();

  assert.equal(data.revenue, 0);
  assert.equal(data.expenses, 0);
  assert.equal(data.net, 0);
  assert.deepEqual(data.methods, [
    { method: "card", amount: 0, share: 0 },
    { method: "online", amount: 0, share: 0 },
    { method: "cash", amount: 0, share: 0 },
  ]);
});

test("transactions endpoint supports filters, search, range, and pagination", async () => {
  await seedUsers();
  const token = await loginToken("admin.pay@example.com");

  await makeOrder({
    customerName: "Alice Green",
    method: "card",
    paymentStatus: "paid",
    transactionId: "TXN-CARD-01",
    total: 3500,
  });
  await makeOrder({
    customerName: "Bob White",
    method: "online",
    paymentStatus: "paid",
    transactionId: "TXN-ONL-02",
    total: 4200,
  });
  await makeOrder({
    customerName: "Charlie Cash",
    method: "cash",
    paymentStatus: "pending",
    transactionId: "",
    total: 1800,
  });
  await makeOrder({
    customerName: "Old Order",
    method: "card",
    paymentStatus: "paid",
    transactionId: "TXN-OLD-99",
    total: 9000,
    daysAgo: 12,
  });

  const filtered = await request(
    "/api/v1/payments/transactions?range=7d&method=card&status=paid&search=TXN-CARD",
    { token },
  );
  assert.equal(filtered.status, 200);
  const filteredBody = await filtered.json();
  assert.equal(filteredBody.data.transactions.length, 1);
  assert.equal(filteredBody.data.transactions[0].customerName, "Alice Green");
  assert.equal(filteredBody.data.transactions[0].transactionId, "TXN-CARD-01");

  const paged = await request("/api/v1/payments/transactions?range=7d&page=1&limit=2", { token });
  assert.equal(paged.status, 200);
  const pagedBody = await paged.json();
  assert.equal(pagedBody.data.transactions.length, 2);
  assert.equal(pagedBody.data.pagination.total, 3);
  assert.equal(pagedBody.data.pagination.totalPages, 2);

  const invalid = await request("/api/v1/payments/transactions?range=90d", { token });
  assert.equal(invalid.status, 400);
});
