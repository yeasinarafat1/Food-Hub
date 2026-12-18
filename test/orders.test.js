import assert from "node:assert/strict";
import { once } from "node:events";
import { after, before, beforeEach, test } from "node:test";
import bcrypt from "bcrypt";
import mongoose from "mongoose";

process.env.JWT_ACCESS_SECRET = "test-access-secret-for-orders";
process.env.NODE_ENV = "test";
process.env.FAKE_PAYMENT_DELAY_MS = "0";

const TEST_DB_URI =
  process.env.MONGO_URI_TEST_ORDERS || "mongodb://127.0.0.1:27017/foodhub_orders_test";
const PASSWORD = "password123";

let app;
let server;
let baseUrl;
let User;
let Table;
let Reservation;
let FoodItem;
let Category;
let Order;
let RestaurantSetting;

before(async () => {
  await mongoose.connect(TEST_DB_URI);
  await mongoose.connection.dropDatabase();

  const [
    userModule,
    tableModule,
    reservationModule,
    foodModule,
    categoryModule,
    orderModule,
    settingModule,
  ] = await Promise.all([
    import("../src/models/User.js"),
    import("../src/models/Table.js"),
    import("../src/models/Reservation.js"),
    import("../src/models/FoodItem.js"),
    import("../src/models/Category.js"),
    import("../src/models/Order.js"),
    import("../src/models/RestaurantSetting.js"),
  ]);
  User = userModule.default;
  Table = tableModule.default;
  Reservation = reservationModule.default;
  FoodItem = foodModule.default;
  Category = categoryModule.default;
  Order = orderModule.default;
  RestaurantSetting = settingModule.default;
  app = (await import("../src/app.js")).default;

  server = app.listen(0);
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Table.deleteMany({}),
    Reservation.deleteMany({}),
    FoodItem.deleteMany({}),
    Category.deleteMany({}),
    Order.deleteMany({}),
    RestaurantSetting.deleteMany({}),
  ]);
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

const futureAt = (minutesFromNow) => new Date(Date.now() + minutesFromNow * 60_000);

async function seedUsers() {
  const passwordHash = await bcrypt.hash(PASSWORD, 4);
  await User.create([
    {
      first_name: "Ada",
      last_name: "Admin",
      email: "admin.ord@example.com",
      phone_number: "+15550001111",
      passwordHash,
      role: "admin",
    },
    {
      first_name: "Sam",
      last_name: "Staffer",
      email: "staff.ord@example.com",
      phone_number: "+15550003333",
      passwordHash,
      role: "staff",
    },
    {
      first_name: "Cara",
      last_name: "Customer",
      email: "customer.ord@example.com",
      phone_number: "+15550004444",
      passwordHash,
      role: "customer",
    },
    {
      first_name: "Cody",
      last_name: "Customer",
      email: "customer2.ord@example.com",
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

async function request(pathname, { method = "GET", token, body } = {}) {
  const headers = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (token) headers.authorization = `Bearer ${token}`;
  return fetch(`${baseUrl}${pathname}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function seedMenu() {
  const category = await Category.create({ name: "Burgers", icon: "lunch_dining" });
  const [burger, drink, soldOut] = await FoodItem.create([
    {
      name: "Test Burger",
      category: category._id,
      price: 1400,
      discountPrice: 1200,
      available: true,
    },
    {
      name: "Test Soda",
      category: category._id,
      price: 500,
      available: true,
    },
    {
      name: "Sold Out Dish",
      category: category._id,
      price: 900,
      available: false,
    },
  ]);
  return { category, burger, drink, soldOut };
}

const cardPayment = (cardNumber = "4242 4242 4242 4242") => ({
  method: "card",
  card: {
    cardholderName: "Test Diner",
    cardNumber,
    expiry: "12/30",
    cvc: "123",
  },
});

function deliveryOrderPayload(burger, overrides = {}) {
  return {
    type: "delivery",
    items: [{ menuItem: burger._id.toString(), quantity: 1 }],
    customerName: "Delivery Diner",
    customerPhone: "+15551230000",
    deliveryAddress: { street: "1 Main St", city: "Portland" },
    payment: cardPayment(),
    ...overrides,
  };
}

test("quote prices items from the database and applies settings", async () => {
  const { burger, drink, soldOut } = await seedMenu();

  const quote = await request("/api/v1/orders/quote", {
    method: "POST",
    body: {
      type: "delivery",
      items: [
        {
          menuItem: burger._id.toString(),
          quantity: 2,
          portion: "large",
          extras: ["aioli"],
          unitPrice: 1,
        },
        { menuItem: drink._id.toString(), quantity: 1 },
      ],
    },
  });
  assert.equal(quote.status, 200);
  const data = (await quote.json()).data;

  assert.equal(data.items[0].unitPrice, 1200 + 400 + 150);
  assert.equal(data.items[0].lineTotal, 1750 * 2);
  assert.deepEqual(data.items[0].options, ["Double / Large", "Extra Truffle Aioli"]);
  assert.equal(data.items[1].unitPrice, 500);
  assert.equal(data.subtotal, 4000);
  assert.equal(data.taxAmount, 320);
  assert.equal(data.serviceCharge, 200);
  assert.equal(data.deliveryFee, 0);
  assert.equal(data.total, 4520);

  await RestaurantSetting.create({
    taxBps: 1000,
    serviceChargeBps: 0,
    deliveryFeeEnabled: true,
    deliveryFee: 300,
  });

  const deliveryFeeQuote = await request("/api/v1/orders/quote", {
    method: "POST",
    body: {
      type: "delivery",
      items: [{ menuItem: burger._id.toString(), quantity: 1 }],
    },
  });
  const feeBody = (await deliveryFeeQuote.json()).data;
  assert.equal(feeBody.subtotal, 1200);
  assert.equal(feeBody.taxAmount, 120);
  assert.equal(feeBody.serviceCharge, 0);
  assert.equal(feeBody.deliveryFee, 300);
  assert.equal(feeBody.total, 1620);

  const dineInQuote = await request("/api/v1/orders/quote", {
    method: "POST",
    body: {
      type: "dine-in",
      items: [{ menuItem: burger._id.toString(), quantity: 1 }],
    },
  });
  assert.equal((await dineInQuote.json()).data.deliveryFee, 0);

  const soldOutQuote = await request("/api/v1/orders/quote", {
    method: "POST",
    body: {
      type: "delivery",
      items: [{ menuItem: soldOut._id.toString(), quantity: 1 }],
    },
  });
  assert.equal(soldOutQuote.status, 400);

  const unknownQuote = await request("/api/v1/orders/quote", {
    method: "POST",
    body: {
      type: "delivery",
      items: [{ menuItem: new mongoose.Types.ObjectId().toString(), quantity: 1 }],
    },
  });
  assert.equal(unknownQuote.status, 400);

  const emptyQuote = await request("/api/v1/orders/quote", {
    method: "POST",
    body: { type: "delivery", items: [] },
  });
  assert.equal(emptyQuote.status, 400);
});

test("fake payment handles card success, decline, invalid cards, online and cash", async () => {
  await seedUsers();
  const { burger } = await seedMenu();
  const customerToken = await loginToken("customer.ord@example.com");
  const customer = await User.findOne({ email: "customer.ord@example.com" });
  const staffToken = await loginToken("staff.ord@example.com");

  const beforeGuest = await Order.countDocuments({});
  const guest = await request("/api/v1/orders", {
    method: "POST",
    body: deliveryOrderPayload(burger),
  });
  assert.equal(guest.status, 401);
  assert.equal(await Order.countDocuments({}), beforeGuest);

  const paid = await request("/api/v1/orders", {
    method: "POST",
    token: customerToken,
    body: deliveryOrderPayload(burger, {
      payment: cardPayment("4242 4242 4242 4242"),
      items: [{ menuItem: burger._id.toString(), quantity: 2 }],
    }),
  });
  assert.equal(paid.status, 201);
  const paidOrder = (await paid.json()).data.order;
  assert.match(paidOrder.orderNumber, /^ORD-\d{8}-\d{4}$/);
  assert.equal(paidOrder.status, "pending");
  assert.equal(paidOrder.payment.status, "paid");
  assert.equal(paidOrder.payment.method, "card");
  assert.match(paidOrder.payment.transactionId, /^FAKE-CARD-/);
  assert.ok(paidOrder.payment.paidAt);
  assert.equal(paidOrder.customer, customer._id.toString());
  assert.equal(paidOrder.subtotal, 2400);
  assert.equal(paidOrder.taxAmount, 192);
  assert.equal(paidOrder.serviceCharge, 120);
  assert.equal(paidOrder.total, 2712);
  assert.equal(paidOrder.items[0].name, "Test Burger");
  assert.equal(paidOrder.items[0].unitPrice, 1200);
  assert.equal(paidOrder.items[0].lineTotal, 2400);

  const beforeDecline = await Order.countDocuments({});
  const declined = await request("/api/v1/orders", {
    method: "POST",
    token: customerToken,
    body: deliveryOrderPayload(burger, {
      payment: cardPayment("4000 0000 0000 0002"),
    }),
  });
  assert.equal(declined.status, 402);
  assert.match((await declined.json()).message, /declined by fake processor/i);
  assert.equal(await Order.countDocuments({}), beforeDecline);

  const expired = await request("/api/v1/orders", {
    method: "POST",
    token: customerToken,
    body: deliveryOrderPayload(burger, {
      payment: {
        method: "card",
        card: {
          cardholderName: "Test Diner",
          cardNumber: "4242424242424242",
          expiry: "01/20",
          cvc: "123",
        },
      },
    }),
  });
  assert.equal(expired.status, 402);

  const invalidCard = await request("/api/v1/orders", {
    method: "POST",
    token: customerToken,
    body: deliveryOrderPayload(burger, {
      payment: cardPayment("1234"),
    }),
  });
  assert.equal(invalidCard.status, 400);

  const missingCard = await request("/api/v1/orders", {
    method: "POST",
    token: customerToken,
    body: deliveryOrderPayload(burger, { payment: { method: "card" } }),
  });
  assert.equal(missingCard.status, 400);

  const online = await request("/api/v1/orders", {
    method: "POST",
    token: customerToken,
    body: deliveryOrderPayload(burger, { payment: { method: "online" } }),
  });
  assert.equal(online.status, 201);
  const onlineOrder = (await online.json()).data.order;
  assert.equal(onlineOrder.payment.status, "paid");
  assert.match(onlineOrder.payment.transactionId, /^FAKE-ONL-/);

  const cash = await request("/api/v1/orders", {
    method: "POST",
    token: customerToken,
    body: deliveryOrderPayload(burger, { payment: { method: "cash" } }),
  });
  assert.equal(cash.status, 201);
  const cashOrder = (await cash.json()).data.order;
  assert.equal(cashOrder.payment.status, "pending");
  assert.equal(cashOrder.payment.transactionId, "");

  const customerOrder = await request("/api/v1/orders", {
    method: "POST",
    token: customerToken,
    body: deliveryOrderPayload(burger, { payment: { method: "cash" } }),
  });
  assert.equal(customerOrder.status, 201);
  const ownOrder = (await customerOrder.json()).data.order;
  assert.ok(ownOrder.customer);

  const staff = await User.findOne({ email: "staff.ord@example.com" });
  const staffOrder = await request("/api/v1/orders", {
    method: "POST",
    token: staffToken,
    body: deliveryOrderPayload(burger, { payment: { method: "cash" } }),
  });
  assert.equal(staffOrder.status, 201);
  const staffOrderBody = (await staffOrder.json()).data.order;
  assert.equal(staffOrderBody.customer, staff._id.toString());

  const staffMine = await request("/api/v1/orders/mine", { token: staffToken });
  assert.equal(staffMine.status, 200);
  const staffMineOrders = (await staffMine.json()).data.orders;
  assert.ok(staffMineOrders.some((order) => order.id === staffOrderBody.id));

  const adminToken = await loginToken("admin.ord@example.com");
  const admin = await User.findOne({ email: "admin.ord@example.com" });
  const adminOrder = await request("/api/v1/orders", {
    method: "POST",
    token: adminToken,
    body: deliveryOrderPayload(burger, { payment: { method: "cash" } }),
  });
  assert.equal(adminOrder.status, 201);
  assert.equal((await adminOrder.json()).data.order.customer, admin._id.toString());

  const beforeInvalidToken = await Order.countDocuments({});
  const invalidTokenOrder = await request("/api/v1/orders", {
    method: "POST",
    token: "not-a-valid-token",
    body: deliveryOrderPayload(burger, { payment: { method: "cash" } }),
  });
  assert.equal(invalidTokenOrder.status, 401);
  assert.equal(await Order.countDocuments({}), beforeInvalidToken);

  const concurrent = await Promise.all(
    Array.from({ length: 5 }, () =>
      request("/api/v1/orders", {
        method: "POST",
        token: customerToken,
        body: deliveryOrderPayload(burger, { payment: { method: "cash" } }),
      }),
    ),
  );
  assert.ok(concurrent.every((response) => response.status === 201));
  const numbers = (await Promise.all(concurrent.map((response) => response.json()))).map(
    (body) => body.data.order.orderNumber,
  );
  assert.equal(new Set(numbers).size, 5);
});

test("dine-in orders require a valid reservation and snapshot the table", async () => {
  await seedUsers();
  const { burger } = await seedMenu();
  const table = await Table.create({ number: "T-01", seats: 4 });
  await Table.create({ number: "T-02", seats: 4 });
  const customerToken = await loginToken("customer.ord@example.com");
  const otherToken = await loginToken("customer2.ord@example.com");
  const customer = await User.findOne({ email: "customer.ord@example.com" });
  const other = await User.findOne({ email: "customer2.ord@example.com" });

  const reservation = await Reservation.create({
    customer: customer._id,
    customerName: "Cara Customer",
    phone: "+15550004444",
    guests: 4,
    table: table._id,
    startsAt: futureAt(60),
    durationMinutes: 60,
    status: "confirmed",
  });

  const dineInPayload = {
    type: "dine-in",
    items: [{ menuItem: burger._id.toString(), quantity: 1 }],
    customerName: "Cara Customer",
    customerPhone: "+15550004444",
    reservationId: reservation._id.toString(),
    payment: { method: "cash" },
  };

  const created = await request("/api/v1/orders", {
    method: "POST",
    token: customerToken,
    body: dineInPayload,
  });
  assert.equal(created.status, 201);
  const order = (await created.json()).data.order;
  assert.equal(order.type, "dine-in");
  assert.equal(order.table.number, "T-01");
  assert.equal(order.table.seats, 4);
  assert.equal(order.reservation, reservation._id.toString());
  assert.equal(order.payment.status, "pending");
  assert.equal(order.total, 1200 + 96 + 60);

  const mismatch = await request("/api/v1/orders", {
    method: "POST",
    token: otherToken,
    body: dineInPayload,
  });
  assert.equal(mismatch.status, 403);

  const missingReservation = await request("/api/v1/orders", {
    method: "POST",
    token: customerToken,
    body: { ...dineInPayload, reservationId: undefined },
  });
  assert.equal(missingReservation.status, 400);

  const unknownReservation = await request("/api/v1/orders", {
    method: "POST",
    token: customerToken,
    body: {
      ...dineInPayload,
      reservationId: new mongoose.Types.ObjectId().toString(),
    },
  });
  assert.equal(unknownReservation.status, 404);

  const cancelledReservation = await Reservation.create({
    customer: other._id,
    customerName: "Cody Customer",
    phone: "+15550005555",
    guests: 2,
    table: (await Table.findOne({ number: "T-02" }))._id,
    startsAt: futureAt(120),
    durationMinutes: 60,
    status: "cancelled",
  });
  const cancelled = await request("/api/v1/orders", {
    method: "POST",
    token: otherToken,
    body: { ...dineInPayload, reservationId: cancelledReservation._id.toString() },
  });
  assert.equal(cancelled.status, 400);

  const deliveryWithReservation = await request("/api/v1/orders", {
    method: "POST",
    token: customerToken,
    body: deliveryOrderPayload(burger, {
      reservationId: reservation._id.toString(),
    }),
  });
  assert.equal(deliveryWithReservation.status, 400);

  const missingAddress = await request("/api/v1/orders", {
    method: "POST",
    token: customerToken,
    body: deliveryOrderPayload(burger, { deliveryAddress: undefined }),
  });
  assert.equal(missingAddress.status, 400);

  await Reservation.updateOne({ _id: reservation._id }, { status: "seated" });
  const seatedOrder = await request("/api/v1/orders", {
    method: "POST",
    token: customerToken,
    body: dineInPayload,
  });
  assert.equal(seatedOrder.status, 201);
});

test("staff and admin can place dine-in orders on their own reservations only", async () => {
  await seedUsers();
  const { burger } = await seedMenu();
  const [adminTable, staffTable, customerTable] = await Table.create([
    { number: "T-01", seats: 4 },
    { number: "T-02", seats: 4 },
    { number: "T-03", seats: 4 },
  ]);

  const adminToken = await loginToken("admin.ord@example.com");
  const staffToken = await loginToken("staff.ord@example.com");
  const customerToken = await loginToken("customer.ord@example.com");
  const admin = await User.findOne({ email: "admin.ord@example.com" });
  const staff = await User.findOne({ email: "staff.ord@example.com" });
  const customer = await User.findOne({ email: "customer.ord@example.com" });

  const adminReservation = await Reservation.create({
    customer: admin._id,
    customerName: "Ada Admin",
    phone: "+15550001111",
    guests: 2,
    table: adminTable._id,
    startsAt: futureAt(60),
    durationMinutes: 60,
    status: "confirmed",
  });
  const staffReservation = await Reservation.create({
    customer: staff._id,
    customerName: "Sam Staffer",
    phone: "+15550003333",
    guests: 2,
    table: staffTable._id,
    startsAt: futureAt(240),
    durationMinutes: 60,
    status: "confirmed",
  });
  const customerReservation = await Reservation.create({
    customer: customer._id,
    customerName: "Cara Customer",
    phone: "+15550004444",
    guests: 2,
    table: customerTable._id,
    startsAt: futureAt(420),
    durationMinutes: 60,
    status: "confirmed",
  });

  function dineInPayload(reservation, name) {
    return {
      type: "dine-in",
      items: [{ menuItem: burger._id.toString(), quantity: 1 }],
      customerName: name,
      customerPhone: "+15550000000",
      reservationId: reservation._id.toString(),
      payment: { method: "cash" },
    };
  }

  const adminOrder = await request("/api/v1/orders", {
    method: "POST",
    token: adminToken,
    body: dineInPayload(adminReservation, "Ada Admin"),
  });
  assert.equal(adminOrder.status, 201);
  const adminOrderBody = (await adminOrder.json()).data.order;
  assert.equal(adminOrderBody.customer, admin._id.toString());
  assert.equal(adminOrderBody.table.number, "T-01");

  const staffOrder = await request("/api/v1/orders", {
    method: "POST",
    token: staffToken,
    body: dineInPayload(staffReservation, "Sam Staffer"),
  });
  assert.equal(staffOrder.status, 201);
  const staffOrderBody = (await staffOrder.json()).data.order;
  assert.equal(staffOrderBody.customer, staff._id.toString());
  assert.equal(staffOrderBody.table.number, "T-02");

  const staffOnCustomer = await request("/api/v1/orders", {
    method: "POST",
    token: staffToken,
    body: dineInPayload(customerReservation, "Sam Staffer"),
  });
  assert.equal(staffOnCustomer.status, 403);

  const adminOnStaff = await request("/api/v1/orders", {
    method: "POST",
    token: adminToken,
    body: dineInPayload(staffReservation, "Ada Admin"),
  });
  assert.equal(adminOnStaff.status, 403);

  const deliveryOrder = await request("/api/v1/orders", {
    method: "POST",
    token: adminToken,
    body: deliveryOrderPayload(burger, { payment: { method: "cash" } }),
  });
  assert.equal(deliveryOrder.status, 201);
});

test("order lists enforce roles and support filters, search and pagination", async () => {
  await seedUsers();
  const { burger } = await seedMenu();
  const customerToken = await loginToken("customer.ord@example.com");
  const otherToken = await loginToken("customer2.ord@example.com");
  const staffToken = await loginToken("staff.ord@example.com");
  const adminToken = await loginToken("admin.ord@example.com");

  const own = await request("/api/v1/orders", {
    method: "POST",
    token: customerToken,
    body: deliveryOrderPayload(burger, {
      customerName: "Cara Customer",
      customerPhone: "+15550004444",
      payment: { method: "cash" },
    }),
  });
  const ownOrder = (await own.json()).data.order;

  await request("/api/v1/orders", {
    method: "POST",
    token: otherToken,
    body: deliveryOrderPayload(burger, {
      customerName: "Other Diner",
      customerPhone: "+15559998888",
      payment: { method: "online" },
    }),
  });

  const mine = await request("/api/v1/orders/mine", { token: customerToken });
  assert.equal(mine.status, 200);
  const mineOrders = (await mine.json()).data.orders;
  assert.equal(mineOrders.length, 1);
  assert.equal(mineOrders[0].orderNumber, ownOrder.orderNumber);

  assert.equal((await request("/api/v1/orders/mine")).status, 401);
  assert.equal((await request("/api/v1/orders")).status, 401);
  assert.equal(
    (await request("/api/v1/orders", { token: customerToken })).status,
    403,
  );

  const staffList = await request("/api/v1/orders", { token: staffToken });
  assert.equal(staffList.status, 200);
  const staffBody = (await staffList.json()).data;
  assert.equal(staffBody.orders.length, 2);
  assert.equal(staffBody.pagination.total, 2);

  const adminList = await request("/api/v1/orders", { token: adminToken });
  assert.equal(adminList.status, 200);

  const paid = await request("/api/v1/orders?paymentStatus=paid", { token: staffToken });
  assert.equal((await paid.json()).data.orders.length, 1);

  const pending = await request("/api/v1/orders?paymentStatus=pending", { token: staffToken });
  assert.equal((await pending.json()).data.orders.length, 1);

  const byName = await request("/api/v1/orders?search=Other", { token: staffToken });
  assert.equal((await byName.json()).data.orders.length, 1);

  const byNumber = await request(
    `/api/v1/orders?search=${encodeURIComponent(ownOrder.orderNumber)}`,
    { token: staffToken },
  );
  assert.equal((await byNumber.json()).data.orders[0].orderNumber, ownOrder.orderNumber);

  const byPhone = await request("/api/v1/orders?search=9998888", { token: staffToken });
  assert.equal((await byPhone.json()).data.orders[0].customerName, "Other Diner");

  const byType = await request("/api/v1/orders?type=delivery", { token: staffToken });
  assert.equal((await byType.json()).data.orders.length, 2);

  const paged = await request("/api/v1/orders?limit=1&page=1", { token: staffToken });
  const pagedBody = (await paged.json()).data;
  assert.equal(pagedBody.orders.length, 1);
  assert.equal(pagedBody.pagination.totalPages, 2);

  const allUncompleted = await request("/api/v1/orders?uncompleted=true", { token: staffToken });
  assert.equal((await allUncompleted.json()).data.pagination.total, 2);

  for (const nextStatus of ["confirmed", "preparing", "ready", "completed"]) {
    const moved = await request(`/api/v1/orders/${ownOrder.id}/status`, {
      method: "PATCH",
      token: staffToken,
      body: { status: nextStatus },
    });
    assert.equal(moved.status, 200);
  }

  const remaining = await request("/api/v1/orders?uncompleted=true", { token: staffToken });
  const remainingBody = (await remaining.json()).data;
  assert.equal(remainingBody.pagination.total, 1);
  assert.equal(remainingBody.orders[0].customerName, "Other Diner");
});

test("order status transitions, fake refunds and cash mark-paid rules", async () => {
  await seedUsers();
  const { burger } = await seedMenu();
  const customerToken = await loginToken("customer.ord@example.com");
  const staffToken = await loginToken("staff.ord@example.com");

  async function createOrder(payment) {
    const response = await request("/api/v1/orders", {
      method: "POST",
      token: customerToken,
      body: deliveryOrderPayload(burger, { payment }),
    });
    assert.equal(response.status, 201);
    return (await response.json()).data.order;
  }

  async function setStatus(id, status, token = staffToken) {
    return request(`/api/v1/orders/${id}/status`, {
      method: "PATCH",
      token,
      body: { status },
    });
  }

  const flowing = await createOrder({ method: "cash" });
  assert.equal(
    (await setStatus(flowing.id, "confirmed", null)).status,
    401,
  );
  assert.equal(
    (await setStatus(flowing.id, "confirmed", customerToken)).status,
    403,
  );
  assert.equal((await setStatus(flowing.id, "confirmed")).status, 200);
  assert.equal((await setStatus(flowing.id, "preparing")).status, 200);
  assert.equal((await setStatus(flowing.id, "ready")).status, 200);
  assert.equal((await setStatus(flowing.id, "completed")).status, 200);
  assert.equal((await setStatus(flowing.id, "cancelled")).status, 400);

  const invalidJump = await createOrder({ method: "cash" });
  assert.equal((await setStatus(invalidJump.id, "completed")).status, 400);

  const cancelledCash = await createOrder({ method: "cash" });
  const cancelledResponse = await setStatus(cancelledCash.id, "cancelled");
  assert.equal(cancelledResponse.status, 200);
  const cancelledBody = (await cancelledResponse.json()).data.order;
  assert.equal(cancelledBody.status, "cancelled");
  assert.equal(cancelledBody.payment.status, "pending");
  assert.equal(cancelledBody.payment.refundId, "");
  assert.equal(cancelledBody.statusHistory.at(-1).status, "cancelled");

  const cashToPay = await createOrder({ method: "cash" });
  const markPaidPath = `/api/v1/orders/${cashToPay.id}/payment`;
  assert.equal(
    (
      await request(markPaidPath, {
        method: "PATCH",
        token: customerToken,
        body: { status: "paid" },
      })
    ).status,
    403,
  );
  const paidResponse = await request(markPaidPath, {
    method: "PATCH",
    token: staffToken,
    body: { status: "paid" },
  });
  assert.equal(paidResponse.status, 200);
  const paidBody = (await paidResponse.json()).data.order;
  assert.equal(paidBody.payment.status, "paid");
  assert.match(paidBody.payment.transactionId, /^FAKE-CASH-/);
  assert.ok(paidBody.payment.paidAt);

  const paidAgain = await request(markPaidPath, {
    method: "PATCH",
    token: staffToken,
    body: { status: "paid" },
  });
  assert.equal(paidAgain.status, 400);

  const cancelledPaid = await createOrder(cardPayment());
  const refundedResponse = await setStatus(cancelledPaid.id, "cancelled");
  assert.equal(refundedResponse.status, 200);
  const refundedOrder = (await refundedResponse.json()).data.order;
  assert.equal(refundedOrder.status, "cancelled");
  assert.equal(refundedOrder.payment.status, "refunded");
  assert.match(refundedOrder.payment.refundId, /^FAKE-REF-/);
  assert.ok(refundedOrder.payment.refundedAt);

  const cardPaid = await createOrder(cardPayment());
  assert.equal(
    (
      await request(`/api/v1/orders/${cardPaid.id}/payment`, {
        method: "PATCH",
        token: staffToken,
        body: { status: "paid" },
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await request(`/api/v1/orders/${cardPaid.id}/status`, {
        method: "PATCH",
        token: staffToken,
        body: { status: "completed" },
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await request(`/api/v1/orders/${new mongoose.Types.ObjectId()}/status`, {
        method: "PATCH",
        token: staffToken,
        body: { status: "confirmed" },
      })
    ).status,
    404,
  );
});

test("cancelling a reservation cancels linked orders but blocks while preparing", async () => {
  await seedUsers();
  const { burger } = await seedMenu();
  const staffToken = await loginToken("staff.ord@example.com");
  const customerToken = await loginToken("customer.ord@example.com");
  const customer = await User.findOne({ email: "customer.ord@example.com" });
  const table = await Table.create({ number: "T-01", seats: 4 });

  async function makeReservation(offsetMinutes) {
    return Reservation.create({
      customer: customer._id,
      customerName: "Cara Customer",
      phone: "+15550004444",
      guests: 2,
      table: table._id,
      startsAt: futureAt(offsetMinutes),
      durationMinutes: 60,
      status: "confirmed",
    });
  }

  async function makeDineInOrder(reservation, payment) {
    const response = await request("/api/v1/orders", {
      method: "POST",
      token: customerToken,
      body: {
        type: "dine-in",
        items: [{ menuItem: burger._id.toString(), quantity: 1 }],
        customerName: "Cara Customer",
        customerPhone: "+15550004444",
        reservationId: reservation._id.toString(),
        payment,
      },
    });
    assert.equal(response.status, 201);
    return (await response.json()).data.order;
  }

  async function cancelReservation(reservation) {
    return request(`/api/v1/reservations/${reservation._id}/status`, {
      method: "PATCH",
      token: staffToken,
      body: { status: "cancelled" },
    });
  }

  const paidReservation = await makeReservation(60);
  const paidOrder = await makeDineInOrder(paidReservation, cardPayment());
  assert.equal((await cancelReservation(paidReservation)).status, 200);
  const refunded = await Order.findById(paidOrder.id);
  assert.equal(refunded.status, "cancelled");
  assert.equal(refunded.payment.status, "refunded");
  assert.match(refunded.payment.refundId, /^FAKE-REF-/);

  const pendingReservation = await makeReservation(120);
  await makeDineInOrder(pendingReservation, { method: "cash" });
  assert.equal((await cancelReservation(pendingReservation)).status, 200);
  const pendingOrders = await Order.find({ reservation: pendingReservation._id });
  assert.equal(pendingOrders[0].status, "cancelled");
  assert.equal(pendingOrders[0].payment.status, "pending");

  const preparingReservation = await makeReservation(180);
  const preparingOrder = await makeDineInOrder(preparingReservation, { method: "cash" });
  for (const status of ["confirmed", "preparing"]) {
    const moved = await request(`/api/v1/orders/${preparingOrder.id}/status`, {
      method: "PATCH",
      token: staffToken,
      body: { status },
    });
    assert.equal(moved.status, 200);
  }
  const blocked = await cancelReservation(preparingReservation);
  assert.equal(blocked.status, 400);
  assert.match((await blocked.json()).message, /linked order is being prepared/i);
  const stillThere = await Reservation.findById(preparingReservation._id);
  assert.equal(stillThere.status, "confirmed");
});
