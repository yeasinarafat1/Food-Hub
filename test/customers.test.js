import assert from "node:assert/strict";
import { once } from "node:events";
import { after, before, beforeEach, test } from "node:test";
import bcrypt from "bcrypt";
import mongoose from "mongoose";

process.env.JWT_ACCESS_SECRET = "test-access-secret-for-customers-api";
process.env.NODE_ENV = "test";

const TEST_DB_URI =
  process.env.MONGO_URI_TEST_CUSTOMERS || "mongodb://127.0.0.1:27017/foodhub_customers_test";
const PASSWORD = "password123";

let app;
let server;
let baseUrl;
let User;
let Session;
let Order;
let orderSequence = 1000;

before(async () => {
  await mongoose.connect(TEST_DB_URI);
  await mongoose.connection.dropDatabase();

  const [userModule, sessionModule, orderModule] = await Promise.all([
    import("../src/models/User.js"),
    import("../src/models/Session.js"),
    import("../src/models/Order.js"),
  ]);
  User = userModule.default;
  Session = sessionModule.default;
  Order = orderModule.default;
  app = (await import("../src/app.js")).default;

  server = app.listen(0);
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Session.deleteMany({}), Order.deleteMany({})]);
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
  const [admin, manager, staff, cara, cody, noOrders] = await User.create([
    {
      first_name: "Ada",
      last_name: "Admin",
      email: "admin.cust@example.com",
      phone_number: "+15550001111",
      passwordHash,
      role: "admin",
    },
    {
      first_name: "Mona",
      last_name: "Manager",
      email: "manager.cust@example.com",
      phone_number: "+15550002222",
      passwordHash,
      role: "manager",
    },
    {
      first_name: "Sam",
      last_name: "Staffer",
      email: "staff.cust@example.com",
      phone_number: "+15550003333",
      passwordHash,
      role: "staff",
    },
    {
      first_name: "Cara",
      last_name: "Customer",
      email: "cara.cust@example.com",
      phone_number: "+15554440001",
      passwordHash,
      role: "customer",
    },
    {
      first_name: "Cody",
      last_name: "Customer",
      email: "cody.cust@example.com",
      phone_number: "+15554440002",
      passwordHash,
      role: "customer",
    },
    {
      first_name: "Nina",
      last_name: "Newcomer",
      email: "nina.cust@example.com",
      phone_number: "+15554440003",
      passwordHash,
      role: "customer",
    },
  ]);

  return { admin, manager, staff, cara, cody, noOrders };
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
  const headers = {};
  if (token) headers.authorization = `Bearer ${token}`;
  return fetch(`${baseUrl}${pathname}`, { headers });
}

async function makeOrder({ customer, status = "pending", paymentStatus = "paid", total, createdAt }) {
  orderSequence += 1;
  const order = await Order.create({
    orderNumber: `ORD-TEST-${orderSequence}`,
    customer: customer._id,
    customerName: `${customer.first_name} ${customer.last_name}`,
    customerPhone: customer.phone_number,
    type: "delivery",
    deliveryAddress: { street: "1 Main St", city: "Portland" },
    items: [{ name: "Test Burger", unitPrice: total, quantity: 1 }],
    subtotal: total,
    taxAmount: 0,
    serviceCharge: 0,
    deliveryFee: 0,
    discountAmount: 0,
    total,
    payment: { method: "card", status: paymentStatus },
    status,
  });

  if (createdAt) {
    await Order.collection.updateOne({ _id: order._id }, { $set: { createdAt } });
  }

  return order;
}

test("customer endpoints enforce staff roles", async () => {
  const { cara, staff } = await seedUsers();
  const customerToken = await loginToken(cara.email);

  assert.equal((await request("/api/v1/customers")).status, 401);
  assert.equal((await request("/api/v1/customers", { token: customerToken })).status, 403);
  assert.equal(
    (await request(`/api/v1/customers/${cara._id}`, { token: customerToken })).status,
    403,
  );

  for (const email of [staff.email, "manager.cust@example.com", "admin.cust@example.com"]) {
    const token = await loginToken(email);
    assert.equal((await request("/api/v1/customers", { token })).status, 200);
    assert.equal((await request(`/api/v1/customers/${cara._id}`, { token })).status, 200);
  }
});

test("customer list shows only customer accounts with order totals, search and pagination", async () => {
  const { cara, cody, noOrders, staff } = await seedUsers();
  const token = await loginToken(staff.email);

  await makeOrder({ customer: cara, status: "completed", total: 5000 });
  await makeOrder({ customer: cara, status: "pending", paymentStatus: "pending", total: 3000 });
  await makeOrder({
    customer: cara,
    status: "cancelled",
    paymentStatus: "refunded",
    total: 9000,
  });
  await makeOrder({ customer: cody, status: "completed", total: 2000 });

  const response = await request("/api/v1/customers", { token });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.success, true);
  assert.equal(body.data.pagination.total, 3);
  assert.equal(body.data.pagination.page, 1);
  assert.equal(body.data.pagination.totalPages, 1);

  const [first, second, third] = body.data.customers;
  assert.equal(first.id, cara._id.toString());
  assert.equal(first.name, "Cara Customer");
  assert.equal(first.email, cara.email);
  assert.equal(first.phone, cara.phone_number);
  assert.ok(first.createdAt);
  assert.equal(first.totalOrders, 2);
  assert.equal(first.totalSpent, 5000);
  assert.equal(second.id, cody._id.toString());
  assert.equal(second.totalOrders, 1);
  assert.equal(second.totalSpent, 2000);
  assert.equal(third.id, noOrders._id.toString());
  assert.equal(third.totalOrders, 0);
  assert.equal(third.totalSpent, 0);

  const serialized = JSON.stringify(body);
  assert.ok(!serialized.includes("passwordHash"));
  assert.ok(!serialized.includes("admin.cust@example.com"));
  assert.ok(!serialized.includes("staff.cust@example.com"));

  const paged = await request("/api/v1/customers?limit=2&page=2", { token });
  const pagedBody = (await paged.json()).data;
  assert.equal(pagedBody.customers.length, 1);
  assert.equal(pagedBody.customers[0].id, noOrders._id.toString());
  assert.equal(pagedBody.pagination.totalPages, 2);

  const byFirstName = await request("/api/v1/customers?search=cody", { token });
  assert.deepEqual(
    (await byFirstName.json()).data.customers.map((customer) => customer.id),
    [cody._id.toString()],
  );

  const byFullName = await request(
    `/api/v1/customers?search=${encodeURIComponent("Nina Newcomer")}`,
    { token },
  );
  assert.deepEqual(
    (await byFullName.json()).data.customers.map((customer) => customer.id),
    [noOrders._id.toString()],
  );

  const byEmail = await request("/api/v1/customers?search=cara.cust", { token });
  assert.equal((await byEmail.json()).data.customers[0].id, cara._id.toString());

  const byPhone = await request("/api/v1/customers?search=0002", { token });
  assert.equal((await byPhone.json()).data.customers[0].id, cody._id.toString());

  const noMatch = await request("/api/v1/customers?search=nobody", { token });
  const noMatchBody = (await noMatch.json()).data;
  assert.equal(noMatchBody.customers.length, 0);
  assert.equal(noMatchBody.pagination.total, 0);
  assert.equal(noMatchBody.pagination.totalPages, 1);

  const tooBig = await request("/api/v1/customers?limit=500", { token });
  assert.equal(tooBig.status, 400);
});

test("customer detail returns profile stats and the 10 most recent non-cancelled orders", async () => {
  const { cara, staff } = await seedUsers();
  const token = await loginToken(staff.email);
  const baseTime = Date.parse("2026-12-01T10:00:00.000Z");

  for (let index = 0; index < 12; index += 1) {
    await makeOrder({
      customer: cara,
      status: "completed",
      total: 1000 + index,
      createdAt: new Date(baseTime + index * 60_000),
    });
  }
  await makeOrder({
    customer: cara,
    status: "pending",
    paymentStatus: "pending",
    total: 7777,
    createdAt: new Date(baseTime + 13 * 60_000),
  });
  await makeOrder({
    customer: cara,
    status: "cancelled",
    paymentStatus: "refunded",
    total: 99999,
    createdAt: new Date(baseTime + 14 * 60_000),
  });

  const response = await request(`/api/v1/customers/${cara._id}`, { token });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.success, true);

  const { customer, orders } = body.data;
  assert.equal(customer.id, cara._id.toString());
  assert.equal(customer.name, "Cara Customer");
  assert.equal(customer.totalOrders, 13);
  assert.equal(customer.totalSpent, 12 * 1000 + (0 + 11) * 12 / 2);

  assert.equal(orders.length, 10);
  assert.equal(orders[0].total, 7777);
  assert.equal(orders[0].status, "pending");
  assert.equal(orders[0].orderNumber.startsWith("ORD-TEST-"), true);
  assert.ok(orders[0].createdAt);
  const timestamps = orders.map((order) => Date.parse(order.createdAt));
  assert.deepEqual(timestamps, [...timestamps].sort((a, b) => b - a));
  assert.ok(orders.every((order) => order.status !== "cancelled"));
  assert.ok(orders.every((order) => order.total !== 99999));

  const staffProfile = await request(`/api/v1/customers/${staff._id}`, { token });
  assert.equal(staffProfile.status, 404);
  assert.equal((await staffProfile.json()).message, "Customer not found");

  const unknown = await request(`/api/v1/customers/${new mongoose.Types.ObjectId()}`, { token });
  assert.equal(unknown.status, 404);

  const invalid = await request("/api/v1/customers/not-an-id", { token });
  assert.equal(invalid.status, 404);
});
