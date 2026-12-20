import assert from "node:assert/strict";
import { test } from "node:test";
import mongoose from "mongoose";
import Category from "../src/models/Category.js";
import Expense from "../src/models/Expense.js";
import FoodItem from "../src/models/FoodItem.js";
import Ingredient from "../src/models/Ingredient.js";
import Order, {
  ORDER_STATUSES,
  ORDER_STATUS_TRANSITIONS,
  ORDER_TYPES,
} from "../src/models/Order.js";
import Payment, {
  PAYMENT_PROVIDERS,
  PAYMENT_RECORD_STATUSES,
} from "../src/models/Payment.js";
import Reservation, {
  INACTIVE_RESERVATION_STATUSES,
  RESERVATION_STATUSES,
} from "../src/models/Reservation.js";
import RestaurantSetting from "../src/models/RestaurantSetting.js";
import Stock from "../src/models/Stock.js";
import Table from "../src/models/Table.js";
import User from "../src/models/User.js";

const objectId = () => new mongoose.Types.ObjectId();

async function expectValidationError(document, path) {
  await assert.rejects(
    () => document.validate(),
    (error) => {
      assert.equal(error.name, "ValidationError");
      assert.ok(
        error.errors[path],
        `expected a validation error on "${path}", got: ${Object.keys(error.errors).join(", ")}`,
      );
      return true;
    },
  );
}

function validUser(overrides = {}) {
  return new User({
    first_name: "Elena",
    last_name: "Rostova",
    email: "elena.rostova@example.com",
    phone_number: "+1 (555) 234-8910",
    passwordHash: "hashed-password",
    ...overrides,
  });
}

function validDineInOrder(overrides = {}) {
  return new Order({
    orderNumber: "ORD-1001",
    customerName: "Elena Rostova",
    customerPhone: "+1 (555) 234-8910",
    type: "dine-in",
    reservation: objectId(),
    tableNumber: "T-04",
    items: [
      { name: "Crispy Chicken Burger", unitPrice: 1400, quantity: 2 },
      { name: "Sea Salt Fries", unitPrice: 600, quantity: 1 },
    ],
    subtotal: 3400,
    taxAmount: 272,
    serviceCharge: 170,
    deliveryFee: 0,
    discountAmount: 0,
    total: 3842,
    ...overrides,
  });
}

test("User keeps auth defaults and adds role and isActive", async () => {
  const user = validUser();
  assert.equal(user.role, "customer");
  assert.equal(user.isActive, true);
  await user.validate();

  await expectValidationError(validUser({ role: "owner" }), "role");
});

test("Category applies defaults and validates name and sortOrder", async () => {
  const category = new Category({ name: "Burgers" });
  assert.equal(category.icon, "restaurant_menu");
  assert.equal(category.isActive, true);
  assert.equal(category.sortOrder, 0);
  await category.validate();

  await expectValidationError(new Category({}), "name");
  await expectValidationError(new Category({ name: "Burgers", sortOrder: 1.5 }), "sortOrder");
});

test("FoodItem stores integer poisha prices and validates discount < price", async () => {
  const categoryId = objectId();
  const item = new FoodItem({
    name: "Crispy Chicken Burger",
    category: categoryId,
    price: 1400,
  });

  assert.equal(item.available, true);
  assert.equal(item.featured, false);
  assert.equal(item.discountPrice, null);
  await item.validate();

  await new FoodItem({
    name: "Sea Salt Fries",
    category: categoryId,
    price: 600,
    discountPrice: 500,
  }).validate();

  await expectValidationError(
    new FoodItem({ name: "Sea Salt Fries", category: categoryId, price: 6.5 }),
    "price",
  );
  await expectValidationError(
    new FoodItem({ name: "Sea Salt Fries", category: categoryId, price: 600, discountPrice: 600 }),
    "discountPrice",
  );
  await expectValidationError(
    new FoodItem({ name: "Sea Salt Fries", category: categoryId, price: 600, discountPrice: 500.5 }),
    "discountPrice",
  );
  await expectValidationError(new FoodItem({ name: "Sea Salt Fries", price: 600 }), "category");
});

test("Table normalizes its number and validates seats and status", async () => {
  const table = new Table({ number: "t-01", seats: 4 });

  assert.equal(table.number, "T-01");
  assert.equal(table.status, "available");
  assert.equal(table.isActive, true);
  assert.equal(table.bookingVersion, 0);
  await table.validate();

  await expectValidationError(new Table({ number: "T-02", seats: 4.5 }), "seats");
  await expectValidationError(new Table({ number: "T-03", seats: 0 }), "seats");
  await expectValidationError(
    new Table({ number: "T-04", seats: 4, status: "cleaning" }),
    "status",
  );
});

test("Reservation computes endsAt from startsAt and duration", async () => {
  const startsAt = new Date("2026-12-20T19:00:00.000Z");
  const reservation = new Reservation({
    customerName: "Rahim Ahmed",
    phone: "+1 (555) 318-4490",
    guests: 4,
    table: objectId(),
    startsAt,
  });

  await reservation.validate();
  assert.equal(reservation.status, "confirmed");
  assert.equal(reservation.durationMinutes, 60);
  assert.equal(reservation.endsAt.toISOString(), "2026-12-20T20:00:00.000Z");

  const longer = new Reservation({
    customerName: "Sara Khan",
    phone: "+1 (555) 720-1982",
    guests: 2,
    table: objectId(),
    startsAt,
    durationMinutes: 90,
  });
  await longer.validate();
  assert.equal(longer.endsAt.toISOString(), "2026-12-20T20:30:00.000Z");

  await expectValidationError(
    new Reservation({
      customerName: "Sara Khan",
      phone: "+1 (555) 720-1982",
      guests: 0,
      table: objectId(),
      startsAt,
    }),
    "guests",
  );
  await expectValidationError(
    new Reservation({
      customerName: "Sara Khan",
      phone: "+1 (555) 720-1982",
      guests: 2,
      table: objectId(),
      startsAt,
      status: "pending",
    }),
    "status",
  );

  assert.ok(RESERVATION_STATUSES.includes("no-show"));
  assert.deepEqual(INACTIVE_RESERVATION_STATUSES, ["cancelled", "no-show", "completed"]);
});

test("Order computes line totals and validates totals and payment defaults", async () => {
  const order = validDineInOrder();
  await order.validate();

  assert.equal(order.items[0].lineTotal, 2800);
  assert.equal(order.items[1].lineTotal, 600);
  assert.equal(order.payment.method, "cash");
  assert.equal(order.payment.status, "pending");
  assert.equal(order.status, "pending");
  assert.equal(order.canTransitionTo("confirmed"), true);
  assert.equal(order.canTransitionTo("preparing"), false);

  const readyOrder = validDineInOrder({ status: "ready" });
  assert.equal(readyOrder.canTransitionTo("completed"), true);
  assert.equal(readyOrder.canTransitionTo("cancelled"), false);
  assert.equal(ORDER_STATUS_TRANSITIONS.completed.length, 0);
  assert.deepEqual(ORDER_TYPES, ["dine-in", "delivery"]);
  assert.deepEqual(ORDER_STATUSES, [
    "pending",
    "confirmed",
    "preparing",
    "ready",
    "completed",
    "cancelled",
  ]);
});

test("Order enforces dine-in and delivery rules", async () => {
  await expectValidationError(validDineInOrder({ reservation: null }), "reservation");

  await expectValidationError(
    validDineInOrder({ total: 9999 }),
    "total",
  );

  await expectValidationError(
    validDineInOrder({
      items: [{ name: "Crispy Chicken Burger", unitPrice: 1400.5, quantity: 1 }],
      subtotal: 1400,
      taxAmount: 0,
      serviceCharge: 0,
      total: 1400,
    }),
    "items.0.unitPrice",
  );

  await expectValidationError(validDineInOrder({ items: [] }), "items");
  await expectValidationError(validDineInOrder({ status: "delivered" }), "status");

  const deliveryWithoutAddress = validDineInOrder({
    type: "delivery",
    reservation: null,
    tableNumber: "",
  });
  await expectValidationError(deliveryWithoutAddress, "deliveryAddress");

  const deliveryWithReservation = validDineInOrder({
    type: "delivery",
    deliveryAddress: { street: "742 Evergreen Terrace", city: "Portland", area: "OR" },
  });
  await expectValidationError(deliveryWithReservation, "reservation");

  const delivery = validDineInOrder({
    type: "delivery",
    reservation: null,
    tableNumber: "",
    deliveryAddress: { street: "742 Evergreen Terrace", city: "Portland", area: "OR" },
    deliveryFee: 300,
    discountAmount: 100,
    total: 4042,
  });
  await delivery.validate();
  assert.equal(delivery.deliveryAddress.city, "Portland");
  assert.equal(delivery.deliveryFee, 300);
});

test("Expense validates integer poisha amounts and category", async () => {
  const expense = new Expense({ title: "Organic Produce", amount: 64000 });
  assert.equal(expense.category, "ingredients");
  await expense.validate();

  await expectValidationError(new Expense({ title: "Organic Produce", amount: 12.5 }), "amount");
  await expectValidationError(
    new Expense({ title: "Organic Produce", amount: 100, category: "rent" }),
    "category",
  );
  await expectValidationError(new Expense({ amount: 100 }), "title");
});

test("RestaurantSetting has singleton defaults and validates ranges", async () => {
  const setting = new RestaurantSetting({});
  assert.equal(setting.key, "default");
  assert.equal(setting.taxBps, 800);
  assert.equal(setting.serviceChargeBps, 500);
  assert.equal(setting.deliveryFeeEnabled, false);
  assert.equal(setting.deliveryFee, 0);
  assert.equal(setting.reservationDurationMinutes, 60);
  assert.equal(setting.reservationBufferMinutes, 15);
  assert.equal(setting.preferences.acceptOnlineOrders, true);
  assert.equal(setting.profile.name, "FoodHub Bistro & Kitchen");
  await setting.validate();

  await expectValidationError(new RestaurantSetting({ taxBps: 12000 }), "taxBps");
  await expectValidationError(new RestaurantSetting({ serviceChargeBps: 2.5 }), "serviceChargeBps");
  await expectValidationError(new RestaurantSetting({ deliveryFee: 10.5 }), "deliveryFee");
  await expectValidationError(
    new RestaurantSetting({ reservationDurationMinutes: 5 }),
    "reservationDurationMinutes",
  );
});

test("Ingredient validates catalog fields and Stock validates quantities", async () => {
  const ingredient = new Ingredient({
    name: "Tomato",
  });
  assert.equal(ingredient.unit, "pcs");
  assert.equal(ingredient.isActive, true);
  await ingredient.validate();

  await expectValidationError(new Ingredient({ unit: "kg" }), "name");

  const stock = new Stock({
    ingredient: objectId(),
    quantity: 2.5,
    lowStockThreshold: 5,
  });
  await stock.validate();

  await expectValidationError(
    new Stock({ quantity: 1, lowStockThreshold: 1 }),
    "ingredient",
  );
  await expectValidationError(
    new Stock({ ingredient: objectId(), quantity: -1, lowStockThreshold: 1 }),
    "quantity",
  );
});

test("models declare the expected indexes", () => {
  const indexKeys = (model) =>
    model.schema
      .indexes()
      .map(([fields]) => Object.keys(fields).join(","));

  assert.ok(indexKeys(Table).includes("seats,isActive"));
  assert.ok(indexKeys(Reservation).includes("table,startsAt,endsAt,status"));
  assert.ok(indexKeys(Order).includes("status,createdAt"));
  assert.ok(indexKeys(Order).includes("reservation"));
  assert.ok(indexKeys(FoodItem).includes("featured"));
  assert.ok(indexKeys(Expense).includes("date"));
  assert.ok(indexKeys(Ingredient).includes("isActive,name"));
  assert.ok(indexKeys(Stock).includes("quantity,lowStockThreshold"));
  assert.ok(indexKeys(Payment).includes("customer,createdAt"));
  assert.ok(indexKeys(Payment).includes("status,createdAt"));
  assert.ok(indexKeys(Payment).includes("order"));
});

test("Payment validates poisha amount, provider and status enums", async () => {
  const payment = new Payment({
    order: objectId(),
    orderNumber: "ORD-20261220-0001",
    customer: objectId(),
    customerName: "Sara Khan",
    amount: 15500,
    transactionId: "TXN-TEST-001",
  });
  assert.equal(payment.provider, "sslcommerz");
  assert.equal(payment.status, "pending");
  assert.equal(payment.currency, "BDT");
  await payment.validate();

  await expectValidationError(
    new Payment({
      order: objectId(),
      orderNumber: "ORD-20261220-0002",
      customerName: "Sara Khan",
      amount: 12.5,
    }),
    "amount",
  );
  await expectValidationError(
    new Payment({
      order: objectId(),
      orderNumber: "ORD-20261220-0003",
      customerName: "Sara Khan",
      amount: 1000,
      provider: "stripe",
    }),
    "provider",
  );
  assert.ok(PAYMENT_PROVIDERS.includes("sslcommerz"));
  assert.ok(PAYMENT_RECORD_STATUSES.includes("failed"));
});
