import assert from "node:assert/strict";
import { once } from "node:events";
import { after, before, beforeEach, test } from "node:test";
import bcrypt from "bcrypt";
import mongoose from "mongoose";

process.env.JWT_ACCESS_SECRET = "test-access-secret-for-order-stats";
process.env.NODE_ENV = "test";
process.env.FAKE_PAYMENT_DELAY_MS = "0";

const TEST_DB_URI =
  process.env.MONGO_URI_TEST_ORDER_STATS || "mongodb://127.0.0.1:27017/foodhub_order_stats_test";
const PASSWORD = "password123";

let app;
let server;
let baseUrl;
let User;
let Order;

before(async () => {
  await mongoose.connect(TEST_DB_URI);
  await mongoose.connection.dropDatabase();

  const [userModule, orderModule] = await Promise.all([
    import("../src/models/User.js"),
    import("../src/models/Order.js"),
  ]);
  User = userModule.default;
  Order = orderModule.default;
  app = (await import("../src/app.js")).default;

  server = app.listen(0);
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Order.deleteMany({})]);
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
      first_name: "Sam",
      last_name: "Staffer",
      email: "staff.stats@example.com",
      phone_number: "+15550002222",
      passwordHash,
      role: "staff",
    },
    {
      first_name: "Cara",
      last_name: "Customer",
      email: "customer.stats@example.com",
      phone_number: "+15550004444",
      passwordHash,
      role: "customer",
    },
    {
      first_name: "Cody",
      last_name: "Customer",
      email: "customer2.stats@example.com",
      phone_number: "+15550005555",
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

let orderSequence = 0;

/**
 * Creates one order directly in the database so the aggregate can be tested in
 * isolation. `daysAgo` backdates createdAt, which timestamps would otherwise set.
 */
async function makeOrder({
  status = "completed",
  paymentStatus = "paid",
  total = 1000,
  items = [{ name: "Burger", quantity: 1 }],
  customer = null,
  daysAgo = 0,
} = {}) {
  orderSequence += 1;
  const subtotal = total;
  const order = await Order.create({
    orderNumber: `ORD-STATS-${orderSequence}`,
    customer,
    customerName: "Test Diner",
    customerPhone: "+15551230000",
    type: "delivery",
    deliveryAddress: { street: "1 Main St", city: "Portland" },
    items: items.map((item) => ({
      name: item.name,
      unitPrice: item.quantity > 0 ? Math.round(total / item.quantity) : total,
      quantity: item.quantity,
    })),
    subtotal,
    taxAmount: 0,
    serviceCharge: 0,
    deliveryFee: 0,
    discountAmount: 0,
    total: subtotal,
    payment: { method: "cash", status: paymentStatus },
    status,
  });

  if (daysAgo > 0) {
    const createdAt = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
    await Order.collection.updateOne({ _id: order._id }, { $set: { createdAt } });
  }

  return order;
}

test("stats require a staff role", async () => {
  await seedUsers();
  const customerToken = await loginToken("customer.stats@example.com");

  assert.equal((await request("/api/v1/orders/stats")).status, 401);
  assert.equal((await request("/api/v1/orders/stats", { token: customerToken })).status, 403);
});

test("revenue counts only paid orders and skips cancelled ones", async () => {
  await seedUsers();
  const token = await loginToken("staff.stats@example.com");

  await makeOrder({ total: 2000, paymentStatus: "paid" });
  await makeOrder({ total: 5000, paymentStatus: "paid", status: "preparing" });
  await makeOrder({ total: 7000, paymentStatus: "pending", status: "pending" });
  await makeOrder({ total: 9000, paymentStatus: "paid", status: "cancelled" });

  const response = await request("/api/v1/orders/stats?range=7d", { token });
  assert.equal(response.status, 200);
  const data = (await response.json()).data;

  assert.equal(data.kpis.revenue, 7000);
  assert.equal(data.kpis.orders, 3);
  assert.equal(data.kpis.uncompleted, 2);
  assert.equal(data.revenueSeries.length, 7);
  assert.equal(
    data.revenueSeries.reduce((sum, day) => sum + day.revenue, 0),
    7000,
  );
});

test("range filters old orders out of the revenue series", async () => {
  await seedUsers();
  const token = await loginToken("staff.stats@example.com");

  await makeOrder({ total: 1000 });
  await makeOrder({ total: 4000, daysAgo: 10 });

  const week = await request("/api/v1/orders/stats?range=7d", { token });
  const month = await request("/api/v1/orders/stats?range=30d", { token });
  const today = await request("/api/v1/orders/stats?range=today", { token });

  assert.equal((await week.json()).data.kpis.revenue, 1000);
  assert.equal((await month.json()).data.kpis.revenue, 5000);
  assert.equal((await today.json()).data.kpis.revenue, 1000);
  assert.equal((await request("/api/v1/orders/stats?range=today", { token }).then((r) => r.json())).data.revenueSeries.length, 1);
});

test("status breakdown and popular dishes describe the range", async () => {
  await seedUsers();
  const token = await loginToken("staff.stats@example.com");

  await makeOrder({ status: "pending", paymentStatus: "pending" });
  await makeOrder({ status: "preparing", paymentStatus: "paid" });
  await makeOrder({
    items: [
      { name: "Burger", quantity: 4 },
      { name: "Fries", quantity: 2 },
    ],
    total: 6000,
  });

  const data = await request("/api/v1/orders/stats?range=7d", { token }).then((r) => r.json());

  assert.deepEqual(
    data.data.statusBreakdown.map((entry) => [entry.status, entry.count]),
    [
      ["pending", 1],
      ["preparing", 1],
      ["completed", 1],
    ],
  );
  assert.equal(
    data.data.statusBreakdown.reduce((sum, entry) => sum + entry.count, 0),
    3,
  );
  assert.deepEqual(data.data.popularDishes, [
    { name: "Burger", quantity: 6 },
    { name: "Fries", quantity: 2 },
  ]);
});

test("customer KPI counts distinct signed-in customers in the range", async () => {
  await seedUsers();
  const token = await loginToken("staff.stats@example.com");
  const [cara, cody] = await User.find({ role: "customer" }).sort({ email: 1 });

  await makeOrder({ customer: cara._id });
  await makeOrder({ customer: cara._id });
  await makeOrder({ customer: cody._id });
  await makeOrder({ customer: null });
  await makeOrder({ customer: cody._id, daysAgo: 20 });

  const data = await request("/api/v1/orders/stats?range=7d", { token }).then((r) => r.json());

  assert.equal(data.data.kpis.customers, 2);
});

test("unknown ranges are rejected", async () => {
  await seedUsers();
  const token = await loginToken("staff.stats@example.com");

  const response = await request("/api/v1/orders/stats?range=90d", { token });

  assert.equal(response.status, 400);
});
