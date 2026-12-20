import assert from "node:assert/strict";
import { once } from "node:events";
import { after, before, beforeEach, test } from "node:test";
import bcrypt from "bcrypt";
import mongoose from "mongoose";

process.env.JWT_ACCESS_SECRET = "test-access-secret-for-sslcommerz";
process.env.NODE_ENV = "test";
process.env.FAKE_PAYMENT_DELAY_MS = "0";
process.env.SSLCOMMERZ_STORE_ID = "test_store_id";
process.env.SSLCOMMERZ_STORE_PASSWD = "test_store_passwd";
process.env.SSLCOMMERZ_IS_LIVE = "false";
process.env.SERVER_PUBLIC_URL = "http://localhost:5001";
process.env.CLIENT_URL = "http://localhost:5173";

const TEST_DB_URI =
  process.env.MONGO_URI_TEST_SSLCOMMERZ || "mongodb://127.0.0.1:27017/foodhub_sslcommerz_test";
const PASSWORD = "password123";

let app;
let server;
let baseUrl;
let User;
let Category;
let FoodItem;
let Order;
let Payment;
let setSslCommerzFetch;

before(async () => {
  await mongoose.connect(TEST_DB_URI);
  await mongoose.connection.dropDatabase();

  const [userMod, catMod, foodMod, orderMod, payMod, sslMod] = await Promise.all([
    import("../src/models/User.js"),
    import("../src/models/Category.js"),
    import("../src/models/FoodItem.js"),
    import("../src/models/Order.js"),
    import("../src/models/Payment.js"),
    import("../src/services/sslcommerz.service.js"),
  ]);
  User = userMod.default;
  Category = catMod.default;
  FoodItem = foodMod.default;
  Order = orderMod.default;
  Payment = payMod.default;
  setSslCommerzFetch = sslMod.setSslCommerzFetch;

  app = (await import("../src/app.js")).default;
  server = app.listen(0);
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(async () => {
  setSslCommerzFetch(null);
  await Promise.all([
    User.deleteMany({}),
    Category.deleteMany({}),
    FoodItem.deleteMany({}),
    Order.deleteMany({}),
    Payment.deleteMany({}),
  ]);
});

after(async () => {
  setSslCommerzFetch(null);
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

async function seedFixture() {
  const passwordHash = await bcrypt.hash(PASSWORD, 4);
  const [manager, staff, customer, otherCustomer] = await User.create([
    {
      first_name: "Mina",
      last_name: "Manager",
      email: "manager.ssl@example.com",
      phone_number: "+8801711000001",
      passwordHash,
      role: "manager",
    },
    {
      first_name: "Sam",
      last_name: "Staff",
      email: "staff.ssl@example.com",
      phone_number: "+8801711000002",
      passwordHash,
      role: "staff",
    },
    {
      first_name: "Nadia",
      last_name: "Rahman",
      email: "nadia@example.com",
      phone_number: "+8801711000003",
      passwordHash,
      role: "customer",
    },
    {
      first_name: "Karim",
      last_name: "Ahmed",
      email: "karim@example.com",
      phone_number: "+8801711000004",
      passwordHash,
      role: "customer",
    },
  ]);

  const category = await Category.create({ name: "Mains", slug: "mains" });
  const dish = await FoodItem.create({
    name: "Kacchi Biryani",
    slug: "kacchi-biryani",
    category: category._id,
    price: 45000, // 450.00 BDT
    isAvailable: true,
  });

  return { manager, staff, customer, otherCustomer, dish };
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

function checkoutBody(dishId) {
  return {
    type: "delivery",
    items: [{ menuItem: dishId.toString(), quantity: 2 }],
    customerName: "Nadia Rahman",
    customerPhone: "+8801711000003",
    customerEmail: "nadia@example.com",
    deliveryAddress: { street: "House 12, Road 4", city: "Dhaka", area: "Dhanmondi" },
  };
}

test("SSLCommerz init requires auth, calculates BDT total server-side, and verifies success callback", async () => {
  const { dish } = await seedFixture();
  const customerToken = await loginToken("nadia@example.com");
  const otherToken = await loginToken("karim@example.com");
  const managerToken = await loginToken("manager.ssl@example.com");
  const staffToken = await loginToken("staff.ssl@example.com");

  // Unauthenticated init rejected
  const unauth = await fetch(`${baseUrl}/api/v1/payments/sslcommerz/init`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(checkoutBody(dish._id)),
  });
  assert.equal(unauth.status, 401);

  let capturedInitForm = null;
  let expectedAmountBdt = null;

  setSslCommerzFetch(async (url, options) => {
    if (String(url).includes("/gwprocess/v4/api.php")) {
      capturedInitForm = Object.fromEntries(new URLSearchParams(options.body));
      expectedAmountBdt = capturedInitForm.total_amount;
      return new Response(
        JSON.stringify({
          status: "SUCCESS",
          GatewayPageURL: "https://sandbox.sslcommerz.com/EasyCheckOut/test-session",
          sessionkey: "SESSION-123",
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }

    if (String(url).includes("/validator/api/validationserverAPI.php")) {
      return new Response(
        JSON.stringify({
          status: "VALID",
          tran_id: capturedInitForm.tran_id,
          amount: expectedAmountBdt,
          currency: "BDT",
          bank_tran_id: "BANK-TXN-999",
          card_type: "BKASH-BKash",
          card_brand: "MOBILEBANKING",
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }

    throw new Error(`Unexpected fetch URL: ${url}`);
  });

  // Init session
  const initRes = await fetch(`${baseUrl}/api/v1/payments/sslcommerz/init`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${customerToken}`,
    },
    body: JSON.stringify(checkoutBody(dish._id)),
  });
  assert.equal(initRes.status, 201);
  const initData = (await initRes.json()).data;

  assert.equal(initData.gatewayUrl, "https://sandbox.sslcommerz.com/EasyCheckOut/test-session");
  assert.equal(capturedInitForm.currency, "BDT");
  assert.equal(capturedInitForm.store_id, "test_store_id");
  // 2 * 45000 = 90000 + 8% tax (7200) + 5% service (4500) = 101700 poisha = 1017.00 BDT
  assert.equal(capturedInitForm.total_amount, "1017.00");

  // Simulate SSLCommerz POST to success_url
  const successRes = await fetch(`${baseUrl}/api/v1/payments/sslcommerz/success`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      tran_id: initData.payment.transactionId,
      val_id: "VAL-12345",
    }).toString(),
    redirect: "manual",
  });
  assert.equal(successRes.status, 302);
  const location = successRes.headers.get("location");
  assert.ok(location.startsWith("http://localhost:5173/payment/result?status=success"));

  // Order and Payment are both paid & synced
  const savedOrder = await Order.findById(initData.order.id);
  assert.equal(savedOrder.payment.status, "paid");
  assert.equal(savedOrder.status, "confirmed");

  const savedPayment = await Payment.findOne({ transactionId: initData.payment.transactionId });
  assert.equal(savedPayment.status, "paid");
  assert.equal(savedPayment.bankTranId, "BANK-TXN-999");
  assert.equal(savedPayment.cardType, "BKASH-BKash");

  // User profile /payments/mine returns only Nadia's payment
  const mineRes = await fetch(`${baseUrl}/api/v1/payments/mine`, {
    headers: { authorization: `Bearer ${customerToken}` },
  });
  assert.equal(mineRes.status, 200);
  const mineData = (await mineRes.json()).data;
  assert.equal(mineData.payments.length, 1);
  assert.equal(mineData.summary.totalPaid, 101700);

  const otherMine = await fetch(`${baseUrl}/api/v1/payments/mine`, {
    headers: { authorization: `Bearer ${otherToken}` },
  });
  assert.equal((await otherMine.json()).data.payments.length, 0);

  // Admin /payments/records enforces manager/admin and lists the record
  const staffRecords = await fetch(`${baseUrl}/api/v1/payments/records`, {
    headers: { authorization: `Bearer ${staffToken}` },
  });
  assert.equal(staffRecords.status, 403);

  const managerRecords = await fetch(
    `${baseUrl}/api/v1/payments/records?provider=sslcommerz&status=paid`,
    { headers: { authorization: `Bearer ${managerToken}` } },
  );
  assert.equal(managerRecords.status, 200);
  const recordsData = (await managerRecords.json()).data;
  assert.equal(recordsData.records.length, 1);
  assert.equal(recordsData.records[0].bankTranId, "BANK-TXN-999");
  assert.equal(recordsData.summary.paid, 1);
});

test("SSLCommerz rejects tampered amount, cleans up on init failure, and handles fail/cancel callbacks", async () => {
  const { dish } = await seedFixture();
  const customerToken = await loginToken("nadia@example.com");

  // 1) Init failure cleans up pending Order and Payment
  setSslCommerzFetch(async () =>
    new Response(
      JSON.stringify({ status: "FAILED", failedreason: "Invalid Store Credential" }),
      { status: 200, headers: { "content-type": "application/json" } },
    ),
  );

  const failInit = await fetch(`${baseUrl}/api/v1/payments/sslcommerz/init`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${customerToken}`,
    },
    body: JSON.stringify(checkoutBody(dish._id)),
  });
  assert.equal(failInit.status, 502);
  assert.equal(await Order.countDocuments({}), 0);
  assert.equal(await Payment.countDocuments({}), 0);

  // 2) Tampered amount on validation keeps order unpaid
  let tranId = "";
  setSslCommerzFetch(async (url, options) => {
    if (String(url).includes("/gwprocess/v4/api.php")) {
      tranId = new URLSearchParams(options.body).get("tran_id");
      return new Response(
        JSON.stringify({
          status: "SUCCESS",
          GatewayPageURL: "https://sandbox.sslcommerz.com/EasyCheckOut/tamper",
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }
    return new Response(
      JSON.stringify({
        status: "VALID",
        tran_id: tranId,
        amount: "1.00", // Tampered!
        currency: "BDT",
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  });

  const init2 = await fetch(`${baseUrl}/api/v1/payments/sslcommerz/init`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${customerToken}`,
    },
    body: JSON.stringify(checkoutBody(dish._id)),
  });
  assert.equal(init2.status, 201);

  const tamperedSuccess = await fetch(`${baseUrl}/api/v1/payments/sslcommerz/success`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ tran_id: tranId, val_id: "VAL-BAD" }).toString(),
    redirect: "manual",
  });
  assert.equal(tamperedSuccess.status, 302);
  assert.ok(tamperedSuccess.headers.get("location").includes("status=failed"));
  assert.equal((await Payment.findOne({ transactionId: tranId })).status, "pending");

  // 3) Cancel callback marks payment and order cancelled
  const cancelRes = await fetch(`${baseUrl}/api/v1/payments/sslcommerz/cancel`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ tran_id: tranId }).toString(),
    redirect: "manual",
  });
  assert.equal(cancelRes.status, 302);
  assert.ok(cancelRes.headers.get("location").includes("status=cancelled"));

  const cancelledPayment = await Payment.findOne({ transactionId: tranId });
  assert.equal(cancelledPayment.status, "cancelled");
  const cancelledOrder = await Order.findById(cancelledPayment.order);
  assert.equal(cancelledOrder.status, "cancelled");
});
