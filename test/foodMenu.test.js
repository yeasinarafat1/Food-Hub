import assert from "node:assert/strict";
import { once } from "node:events";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, beforeEach, test } from "node:test";
import bcrypt from "bcrypt";
import mongoose from "mongoose";

process.env.JWT_ACCESS_SECRET = "test-access-secret-for-food-menu";
process.env.NODE_ENV = "test";

const uploadTempDir = path.join(os.tmpdir(), `foodhub-uploads-${Date.now()}`);
const foodUploadDir = path.join(uploadTempDir, "food");
process.env.UPLOAD_DIR = uploadTempDir;

const TEST_DB_URI =
  process.env.MONGO_URI_TEST_MENU || "mongodb://127.0.0.1:27017/foodhub_menu_test";
const PASSWORD = "password123";
const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

let app;
let server;
let baseUrl;
let User;
let Category;
let FoodItem;

before(async () => {
  await mongoose.connect(TEST_DB_URI);
  await mongoose.connection.dropDatabase();

  const [userModule, categoryModule, foodItemModule, sessionModule] = await Promise.all([
    import("../src/models/User.js"),
    import("../src/models/Category.js"),
    import("../src/models/FoodItem.js"),
    import("../src/models/Session.js"),
  ]);
  User = userModule.default;
  Category = categoryModule.default;
  FoodItem = foodItemModule.default;
  void sessionModule;
  app = (await import("../src/app.js")).default;

  server = app.listen(0);
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Category.deleteMany({}), FoodItem.deleteMany({})]);
  fs.rmSync(foodUploadDir, { recursive: true, force: true });
  fs.mkdirSync(foodUploadDir, { recursive: true });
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
  fs.rmSync(uploadTempDir, { recursive: true, force: true });
});

const uploadedFiles = () =>
  fs.existsSync(foodUploadDir) ? fs.readdirSync(foodUploadDir) : [];

async function seedUsers() {
  const passwordHash = await bcrypt.hash(PASSWORD, 4);
  await User.create([
    {
      first_name: "Ada",
      last_name: "Admin",
      email: "admin.menu@example.com",
      phone_number: "+15550001111",
      passwordHash,
      role: "admin",
    },
    {
      first_name: "Mona",
      last_name: "Manager",
      email: "manager.menu@example.com",
      phone_number: "+15550002222",
      passwordHash,
      role: "manager",
    },
    {
      first_name: "Sam",
      last_name: "Staffer",
      email: "staff.menu@example.com",
      phone_number: "+15550003333",
      passwordHash,
      role: "staff",
    },
    {
      first_name: "Cara",
      last_name: "Customer",
      email: "customer.menu@example.com",
      phone_number: "+15550004444",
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

async function multipartRequest(pathname, { method = "POST", token, fields = {}, file } = {}) {
  const form = new FormData();
  Object.entries(fields).forEach(([key, value]) => form.append(key, String(value)));
  if (file) {
    form.append("image", new Blob([file.buffer], { type: file.type }), file.name);
  }
  const headers = {};
  if (token) headers.authorization = `Bearer ${token}`;
  return fetch(`${baseUrl}${pathname}`, { method, headers, body: form });
}

async function seedCatalog() {
  const [burgers, pizza] = await Category.create([
    { name: "Burgers", icon: "lunch_dining", sortOrder: 1 },
    { name: "Pizza", icon: "local_pizza", sortOrder: 2 },
  ]);

  const [burger, pizzaItem] = await FoodItem.create([
    {
      name: "Crispy Chicken Burger",
      description: "Buttermilk fried chicken",
      category: burgers._id,
      price: 1400,
      available: true,
      featured: true,
    },
    {
      name: "Pizza Margherita",
      description: "Wood-fired sourdough",
      category: pizza._id,
      price: 1800,
      available: true,
      featured: false,
    },
    {
      name: "Spaghetti Carbonara",
      description: "Guanciale and pecorino",
      category: pizza._id,
      price: 1900,
      available: false,
      featured: false,
    },
  ]);

  return { burgers, pizza, burger, pizzaItem };
}

test("public list hides unavailable items and supports filters, sort and pagination", async () => {
  const { burgers } = await seedCatalog();

  const all = await request("/api/v1/food-items");
  assert.equal(all.status, 200);
  const allBody = await all.json();
  assert.equal(allBody.data.items.length, 2);
  assert.equal(allBody.data.pagination.total, 2);
  assert.deepEqual(
    allBody.data.items.map((item) => item.name),
    ["Crispy Chicken Burger", "Pizza Margherita"],
  );
  assert.equal(allBody.data.items[0].category.name, "Burgers");
  assert.equal(allBody.data.items[0].category.icon, "lunch_dining");
  assert.equal(allBody.data.items[0].imageUrl, "");
  assert.equal(allBody.data.items[0].discountPrice, null);

  const byCategory = await request(`/api/v1/food-items?category=${burgers._id}`);
  assert.equal((await byCategory.json()).data.items.length, 1);

  const search = await request("/api/v1/food-items?search=burger");
  assert.equal((await search.json()).data.items.length, 1);

  const sortAsc = await request("/api/v1/food-items?sort=price-asc");
  assert.deepEqual(
    (await sortAsc.json()).data.items.map((item) => item.name),
    ["Crispy Chicken Burger", "Pizza Margherita"],
  );

  const paged = await request("/api/v1/food-items?limit=1&page=1");
  const pagedBody = await paged.json();
  assert.equal(pagedBody.data.items.length, 1);
  assert.equal(pagedBody.data.pagination.totalPages, 2);

  const featured = await request("/api/v1/food-items?featured=true");
  assert.equal((await featured.json()).data.items.length, 1);
});

test("food item management routes enforce roles", async () => {
  await seedUsers();
  const { burger } = await seedCatalog();
  const staffToken = await loginToken("staff.menu@example.com");
  const customerToken = await loginToken("customer.menu@example.com");

  assert.equal((await request("/api/v1/food-items/manage")).status, 401);
  assert.equal(
    (await request("/api/v1/food-items/manage", { token: customerToken })).status,
    403,
  );

  const manage = await request("/api/v1/food-items/manage", { token: staffToken });
  assert.equal(manage.status, 200);
  assert.equal((await manage.json()).data.items.length, 3);

  const create = await multipartRequest("/api/v1/food-items", {
    token: staffToken,
    fields: { name: "Staff Dish", category: burger.category.toString(), price: "900" },
  });
  assert.equal(create.status, 403);

  const update = await multipartRequest(`/api/v1/food-items/${burger._id}`, {
    method: "PATCH",
    token: staffToken,
    fields: { price: "1300" },
  });
  assert.equal(update.status, 403);

  const remove = await request(`/api/v1/food-items/${burger._id}`, {
    method: "DELETE",
    token: staffToken,
  });
  assert.equal(remove.status, 403);
});

test("create with multipart image stores, serves and validates the upload", async () => {
  await seedUsers();
  const { burgers } = await seedCatalog();
  const managerToken = await loginToken("manager.menu@example.com");

  const created = await multipartRequest("/api/v1/food-items", {
    token: managerToken,
    fields: {
      name: "New Burger",
      description: "Tasty burger",
      category: burgers._id.toString(),
      price: "1500",
      discountPrice: "1200",
      available: "true",
      featured: "false",
    },
    file: { buffer: PNG_BYTES, type: "image/png", name: "burger.png" },
  });
  assert.equal(created.status, 201);
  const createdBody = await created.json();
  const item = createdBody.data.item;
  assert.equal(item.name, "New Burger");
  assert.equal(item.price, 1500);
  assert.equal(item.discountPrice, 1200);
  assert.equal(item.category.name, "Burgers");
  assert.match(item.imageUrl, /^\/uploads\/food\/[a-f0-9-]+\.png$/);

  const filename = path.basename(item.imageUrl);
  assert.ok(uploadedFiles().includes(filename));

  const served = await fetch(`${baseUrl}${item.imageUrl}`);
  assert.equal(served.status, 200);

  const beforeInvalid = uploadedFiles().length;
  const badType = await multipartRequest("/api/v1/food-items", {
    token: managerToken,
    fields: { name: "Bad File", category: burgers._id.toString(), price: "900" },
    file: { buffer: Buffer.from("hello"), type: "text/plain", name: "notes.txt" },
  });
  assert.equal(badType.status, 400);
  assert.equal((await badType.json()).message, "Only JPEG, PNG or WebP images are allowed");

  const tooBig = await multipartRequest("/api/v1/food-items", {
    token: managerToken,
    fields: { name: "Big File", category: burgers._id.toString(), price: "900" },
    file: { buffer: Buffer.alloc(5 * 1024 * 1024 + 100), type: "image/jpeg", name: "big.jpg" },
  });
  assert.equal(tooBig.status, 400);
  assert.equal((await tooBig.json()).message, "Image must be 5 MB or smaller");

  const unknownCategory = await multipartRequest("/api/v1/food-items", {
    token: managerToken,
    fields: {
      name: "Orphan Dish",
      category: new mongoose.Types.ObjectId().toString(),
      price: "900",
    },
    file: { buffer: PNG_BYTES, type: "image/png", name: "orphan.png" },
  });
  assert.equal(unknownCategory.status, 400);
  assert.equal((await unknownCategory.json()).message, "Category not found");

  const badDiscount = await multipartRequest("/api/v1/food-items", {
    token: managerToken,
    fields: {
      name: "Bad Discount",
      category: burgers._id.toString(),
      price: "1000",
      discountPrice: "1000",
    },
  });
  assert.equal(badDiscount.status, 400);

  assert.equal(uploadedFiles().length, beforeInvalid);
});

test("update replaces or removes images and delete cleans up the file", async () => {
  await seedUsers();
  const { burgers } = await seedCatalog();
  const adminToken = await loginToken("admin.menu@example.com");

  const created = await multipartRequest("/api/v1/food-items", {
    token: adminToken,
    fields: { name: "Image Dish", category: burgers._id.toString(), price: "1000" },
    file: { buffer: PNG_BYTES, type: "image/png", name: "first.png" },
  });
  const item = (await created.json()).data.item;
  assert.equal(item.discountPrice, null);
  const firstFile = path.basename(item.imageUrl);
  assert.ok(uploadedFiles().includes(firstFile));

  const replaced = await multipartRequest(`/api/v1/food-items/${item.id}`, {
    method: "PATCH",
    token: adminToken,
    fields: { price: "1600" },
    file: { buffer: Buffer.from("jpeg-bytes"), type: "image/jpeg", name: "second.jpg" },
  });
  assert.equal(replaced.status, 200);
  const replacedItem = (await replaced.json()).data.item;
  assert.equal(replacedItem.price, 1600);
  assert.match(replacedItem.imageUrl, /\.jpg$/);
  assert.notEqual(replacedItem.imageUrl, item.imageUrl);
  assert.ok(!uploadedFiles().includes(firstFile));
  const secondFile = path.basename(replacedItem.imageUrl);
  assert.ok(uploadedFiles().includes(secondFile));

  const removed = await multipartRequest(`/api/v1/food-items/${item.id}`, {
    method: "PATCH",
    token: adminToken,
    fields: { removeImage: "true" },
  });
  assert.equal(removed.status, 200);
  assert.equal((await removed.json()).data.item.imageUrl, "");
  assert.ok(!uploadedFiles().includes(secondFile));

  const badDiscount = await multipartRequest(`/api/v1/food-items/${item.id}`, {
    method: "PATCH",
    token: adminToken,
    fields: { discountPrice: "2000" },
  });
  assert.equal(badDiscount.status, 400);

  const created2 = await multipartRequest("/api/v1/food-items", {
    token: adminToken,
    fields: { name: "Delete Me", category: burgers._id.toString(), price: "800" },
    file: { buffer: Buffer.from("webp-bytes"), type: "image/webp", name: "delete.webp" },
  });
  const item2 = (await created2.json()).data.item;
  const deleteFile = path.basename(item2.imageUrl);
  assert.ok(uploadedFiles().includes(deleteFile));

  const deleted = await request(`/api/v1/food-items/${item2.id}`, {
    method: "DELETE",
    token: adminToken,
  });
  assert.equal(deleted.status, 200);
  assert.ok(!uploadedFiles().includes(deleteFile));

  assert.equal(
    (
      await request(`/api/v1/food-items/${item2.id}`, {
        method: "DELETE",
        token: adminToken,
      })
    ).status,
    404,
  );
  assert.equal(
    (
      await multipartRequest("/api/v1/food-items/not-an-id", {
        method: "PATCH",
        token: adminToken,
        fields: { price: "1200" },
      })
    ).status,
    404,
  );
});

test("optional discount price stays null instead of becoming zero", async () => {
  await seedUsers();
  const { burgers } = await seedCatalog();
  const managerToken = await loginToken("manager.menu@example.com");

  const omitted = await multipartRequest("/api/v1/food-items", {
    token: managerToken,
    fields: { name: "No Discount Dish", category: burgers._id.toString(), price: "900" },
  });
  assert.equal(omitted.status, 201);
  const omittedItem = (await omitted.json()).data.item;
  assert.equal(omittedItem.discountPrice, null);

  const blank = await multipartRequest("/api/v1/food-items", {
    token: managerToken,
    fields: {
      name: "Blank Discount Dish",
      category: burgers._id.toString(),
      price: "900",
      discountPrice: "",
    },
  });
  assert.equal(blank.status, 201);
  const blankItem = (await blank.json()).data.item;
  assert.equal(blankItem.discountPrice, null);

  const discounted = await multipartRequest("/api/v1/food-items", {
    token: managerToken,
    fields: {
      name: "Discounted Dish",
      category: burgers._id.toString(),
      price: "2000",
      discountPrice: "1500",
    },
  });
  assert.equal(discounted.status, 201);
  const discountedItem = (await discounted.json()).data.item;
  assert.equal(discountedItem.discountPrice, 1500);

  const untouched = await multipartRequest(`/api/v1/food-items/${discountedItem.id}`, {
    method: "PATCH",
    token: managerToken,
    fields: { name: "Discounted Dish Renamed" },
  });
  assert.equal(untouched.status, 200);
  assert.equal((await untouched.json()).data.item.discountPrice, 1500);

  const cleared = await multipartRequest(`/api/v1/food-items/${discountedItem.id}`, {
    method: "PATCH",
    token: managerToken,
    fields: { discountPrice: "" },
  });
  assert.equal(cleared.status, 200);
  assert.equal((await cleared.json()).data.item.discountPrice, null);

  const invalid = await multipartRequest("/api/v1/food-items", {
    token: managerToken,
    fields: {
      name: "Invalid Discount Dish",
      category: burgers._id.toString(),
      price: "2000",
      discountPrice: "abc",
    },
  });
  assert.equal(invalid.status, 400);
});
