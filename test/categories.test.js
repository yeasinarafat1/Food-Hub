import assert from "node:assert/strict";
import { once } from "node:events";
import { after, before, beforeEach, test } from "node:test";
import bcrypt from "bcrypt";
import mongoose from "mongoose";

process.env.JWT_ACCESS_SECRET = "test-access-secret-for-categories-api";
process.env.NODE_ENV = "test";

const TEST_DB_URI =
  process.env.MONGO_URI_TEST_CATEGORIES ||
  "mongodb://127.0.0.1:27017/foodhub_categories_test";

const PASSWORD = "password123";

let app;
let server;
let baseUrl;
let User;
let Category;
let FoodItem;

before(async () => {
  await mongoose.connect(TEST_DB_URI);
  await mongoose.connection.dropDatabase();

  const [userModule, categoryModule, foodItemModule, sessionModule] =
    await Promise.all([
      import("../src/models/User.js"),
      import("../src/models/Category.js"),
      import("../src/models/FoodItem.js"),
      import("../src/models/Session.js"),
    ]);
  User = userModule.default;
  Category = categoryModule.default;
  FoodItem = foodItemModule.default;
  app = (await import("../src/app.js")).default;

  server = app.listen(0);
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  // Keep the Session model registered for auth logins.
  void sessionModule;
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Category.deleteMany({}), FoodItem.deleteMany({})]);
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
  const [admin, manager, staff, customer] = await User.create([
    {
      first_name: "Ada",
      last_name: "Admin",
      email: "admin.cat@example.com",
      phone_number: "+15550001111",
      passwordHash,
      role: "admin",
    },
    {
      first_name: "Mona",
      last_name: "Manager",
      email: "manager.cat@example.com",
      phone_number: "+15550002222",
      passwordHash,
      role: "manager",
    },
    {
      first_name: "Sam",
      last_name: "Staffer",
      email: "staff.cat@example.com",
      phone_number: "+15550003333",
      passwordHash,
      role: "staff",
    },
    {
      first_name: "Cara",
      last_name: "Customer",
      email: "customer.cat@example.com",
      phone_number: "+15550004444",
      passwordHash,
      role: "customer",
    },
  ]);

  return { admin, manager, staff, customer };
}

async function loginToken(email) {
  const response = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  return body.data.accessToken;
}

async function request(path, { method = "GET", token, body } = {}) {
  const headers = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (token) headers.authorization = `Bearer ${token}`;

  return fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function seedCategories() {
  return Category.create([
    {
      name: "Pizza",
      description: "Wood-fired pizzas",
      icon: "local_pizza",
      isActive: true,
      sortOrder: 1,
    },
    {
      name: "Burgers",
      description: "Brioche burgers",
      icon: "lunch_dining",
      isActive: true,
      sortOrder: 2,
    },
    {
      name: "Drinks",
      description: "Cold drinks",
      icon: "local_cafe",
      isActive: false,
      sortOrder: 0,
    },
  ]);
}

test("public list shows only active categories with item counts and sorted order", async () => {
  const [, burgers] = await seedCategories();
  await FoodItem.create({
    name: "Crispy Chicken Burger",
    category: burgers._id,
    price: 1400,
  });

  const response = await request("/api/v1/categories");
  assert.equal(response.status, 200);
  const body = await response.json();

  assert.equal(body.data.categories.length, 2);
  assert.deepEqual(
    body.data.categories.map((category) => category.name),
    ["Pizza", "Burgers"],
  );
  assert.equal(body.data.categories[1].itemCount, 1);
  assert.equal(body.data.categories[0].itemCount, 0);
  assert.equal(body.data.pagination.total, 2);
});

test("category management routes enforce roles", async () => {
  await seedUsers();
  await seedCategories();
  const staffToken = await loginToken("staff.cat@example.com");
  const customerToken = await loginToken("customer.cat@example.com");

  assert.equal((await request("/api/v1/categories/manage")).status, 401);
  assert.equal(
    (await request("/api/v1/categories/manage", { token: customerToken })).status,
    403,
  );

  const manage = await request("/api/v1/categories/manage", { token: staffToken });
  assert.equal(manage.status, 200);
  assert.equal((await manage.json()).data.categories.length, 3);

  const create = await request("/api/v1/categories", {
    method: "POST",
    token: staffToken,
    body: { name: "Desserts" },
  });
  assert.equal(create.status, 403);

  const [category] = await Category.find({ name: "Pizza" });
  assert.equal(
    (
      await request(`/api/v1/categories/${category._id}`, {
        method: "PATCH",
        token: staffToken,
        body: { isActive: false },
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await request(`/api/v1/categories/${category._id}`, {
        method: "DELETE",
        token: staffToken,
      })
    ).status,
    403,
  );
});

test("manager can create, update and hide categories with validation", async () => {
  await seedUsers();
  await seedCategories();
  const managerToken = await loginToken("manager.cat@example.com");

  const created = await request("/api/v1/categories", {
    method: "POST",
    token: managerToken,
    body: { name: "Desserts", description: "Sweet plates", icon: "cake" },
  });
  assert.equal(created.status, 201);
  const createdBody = await created.json();
  assert.equal(createdBody.data.category.name, "Desserts");
  assert.equal(createdBody.data.category.isActive, true);
  assert.equal(createdBody.data.category.itemCount, 0);
  const categoryId = createdBody.data.category.id;

  const duplicate = await request("/api/v1/categories", {
    method: "POST",
    token: managerToken,
    body: { name: "Desserts" },
  });
  assert.equal(duplicate.status, 409);

  const invalid = await request("/api/v1/categories", {
    method: "POST",
    token: managerToken,
    body: { name: "A" },
  });
  assert.equal(invalid.status, 400);

  const hidden = await request(`/api/v1/categories/${categoryId}`, {
    method: "PATCH",
    token: managerToken,
    body: { isActive: false },
  });
  assert.equal(hidden.status, 200);
  assert.equal((await hidden.json()).data.category.isActive, false);

  const publicList = await request("/api/v1/categories");
  const publicNames = (await publicList.json()).data.categories.map((item) => item.name);
  assert.ok(!publicNames.includes("Desserts"));

  const renameConflict = await request(`/api/v1/categories/${categoryId}`, {
    method: "PATCH",
    token: managerToken,
    body: { name: "Pizza" },
  });
  assert.equal(renameConflict.status, 409);

  assert.equal(
    (
      await request(`/api/v1/categories/${categoryId}`, {
        method: "PATCH",
        token: managerToken,
        body: {},
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await request(`/api/v1/categories/${new mongoose.Types.ObjectId()}`, {
        method: "PATCH",
        token: managerToken,
        body: { isActive: false },
      })
    ).status,
    404,
  );
  assert.equal(
    (
      await request("/api/v1/categories/not-an-id", {
        method: "PATCH",
        token: managerToken,
        body: { isActive: false },
      })
    ).status,
    404,
  );
});

test("delete is blocked while items exist and search/pagination work on manage list", async () => {
  await seedUsers();
  const [, burgers] = await seedCategories();
  const adminToken = await loginToken("admin.cat@example.com");

  const item = await FoodItem.create({
    name: "Sea Salt Fries",
    category: burgers._id,
    price: 600,
  });

  const blocked = await request(`/api/v1/categories/${burgers._id}`, {
    method: "DELETE",
    token: adminToken,
  });
  assert.equal(blocked.status, 400);
  assert.equal(
    (await blocked.json()).message,
    "Cannot delete a category that still has menu items",
  );

  await item.deleteOne();

  const deleted = await request(`/api/v1/categories/${burgers._id}`, {
    method: "DELETE",
    token: adminToken,
  });
  assert.equal(deleted.status, 200);

  const missing = await request(`/api/v1/categories/${burgers._id}`, {
    method: "DELETE",
    token: adminToken,
  });
  assert.equal(missing.status, 404);

  const search = await request("/api/v1/categories/manage?search=piz", {
    token: adminToken,
  });
  assert.equal((await search.json()).data.categories.length, 1);

  const paged = await request("/api/v1/categories/manage?limit=1&page=2", {
    token: adminToken,
  });
  const pagedBody = await paged.json();
  assert.equal(pagedBody.data.categories.length, 1);
  assert.equal(pagedBody.data.pagination.total, 2);
  assert.equal(pagedBody.data.pagination.totalPages, 2);
  assert.equal(pagedBody.data.pagination.page, 2);
});
