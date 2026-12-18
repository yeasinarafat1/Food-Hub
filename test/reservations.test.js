import assert from "node:assert/strict";
import { once } from "node:events";
import { after, before, beforeEach, test } from "node:test";
import bcrypt from "bcrypt";
import mongoose from "mongoose";

process.env.JWT_ACCESS_SECRET = "test-access-secret-for-reservations";
process.env.NODE_ENV = "test";

const TEST_DB_URI =
  process.env.MONGO_URI_TEST_RESERVATIONS ||
  "mongodb://127.0.0.1:27017/foodhub_reservations_test";
const PASSWORD = "password123";

let app;
let server;
let baseUrl;
let User;
let Table;
let Reservation;
let Session;

before(async () => {
  await mongoose.connect(TEST_DB_URI);
  await mongoose.connection.dropDatabase();

  const [userModule, tableModule, reservationModule, sessionModule] = await Promise.all([
    import("../src/models/User.js"),
    import("../src/models/Table.js"),
    import("../src/models/Reservation.js"),
    import("../src/models/Session.js"),
  ]);
  User = userModule.default;
  Table = tableModule.default;
  Reservation = reservationModule.default;
  Session = sessionModule.default;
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
    Session.deleteMany({}),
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
      email: "admin.res@example.com",
      phone_number: "+15550001111",
      passwordHash,
      role: "admin",
    },
    {
      first_name: "Mona",
      last_name: "Manager",
      email: "manager.res@example.com",
      phone_number: "+15550002222",
      passwordHash,
      role: "manager",
    },
    {
      first_name: "Sam",
      last_name: "Staffer",
      email: "staff.res@example.com",
      phone_number: "+15550003333",
      passwordHash,
      role: "staff",
    },
    {
      first_name: "Cara",
      last_name: "Customer",
      email: "customer.res@example.com",
      phone_number: "+15550004444",
      passwordHash,
      role: "customer",
    },
    {
      first_name: "Cody",
      last_name: "Customer",
      email: "customer2.res@example.com",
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

async function reserve({
  token,
  name,
  phone = "+15550100000",
  guests = 2,
  startsAt,
  notes = "",
  forSelf,
}) {
  return request("/api/v1/reservations", {
    method: "POST",
    token,
    body: {
      customerName: name,
      phone,
      guests,
      startsAt: startsAt.toISOString(),
      notes,
      ...(forSelf ? { forSelf: true } : {}),
    },
  });
}

test("availability picks the smallest fitting free table and respects buffer and seats", async () => {
  await Table.create([
    { number: "T-01", seats: 2 },
    { number: "T-02", seats: 4 },
    { number: "T-03", seats: 4 },
    { number: "T-04", seats: 8 },
    { number: "T-05", seats: 2, isActive: false },
  ]);

  const startsAt = futureAt(24 * 60);
  startsAt.setSeconds(0, 0);

  const twoGuests = await request(
    `/api/v1/reservations/availability?startsAt=${startsAt.toISOString()}&guests=2`,
  );
  assert.equal(twoGuests.status, 200);
  const twoBody = (await twoGuests.json()).data;
  assert.equal(twoBody.available, true);
  assert.equal(twoBody.table.number, "T-01");
  assert.equal(twoBody.durationMinutes, 60);
  assert.equal(twoBody.bufferMinutes, 15);
  assert.equal(
    new Date(twoBody.endsAt).getTime() - startsAt.getTime(),
    60 * 60_000,
  );

  const fourGuests = await request(
    `/api/v1/reservations/availability?startsAt=${startsAt.toISOString()}&guests=4`,
  );
  assert.equal((await fourGuests.json()).data.table.number, "T-02");

  const nineGuests = await request(
    `/api/v1/reservations/availability?startsAt=${startsAt.toISOString()}&guests=9`,
  );
  const nineBody = (await nineGuests.json()).data;
  assert.equal(nineBody.available, false);
  assert.equal(nineBody.table, null);

  await Reservation.create({
    customerName: "Existing Guest",
    phone: "+15550111111",
    guests: 2,
    table: (await Table.findOne({ number: "T-01" }))._id,
    startsAt,
    durationMinutes: 60,
    status: "confirmed",
  });

  // 60 minutes later overlaps the 15-minute cleaning buffer, so the next table fits.
  const buffered = new Date(startsAt.getTime() + 60 * 60_000);
  const duringBuffer = await request(
    `/api/v1/reservations/availability?startsAt=${buffered.toISOString()}&guests=2`,
  );
  assert.equal((await duringBuffer.json()).data.table.number, "T-02");

  // 75 minutes after the original start the buffer has passed; T-01 is free.
  const afterBuffer = new Date(startsAt.getTime() + 75 * 60_000);
  const afterBufferRes = await request(
    `/api/v1/reservations/availability?startsAt=${afterBuffer.toISOString()}&guests=2`,
  );
  assert.equal((await afterBufferRes.json()).data.table.number, "T-01");

  const past = await request(
    `/api/v1/reservations/availability?startsAt=${futureAt(-60).toISOString()}&guests=2`,
  );
  assert.equal(past.status, 400);

  const badGuests = await request(
    `/api/v1/reservations/availability?startsAt=${startsAt.toISOString()}&guests=0`,
  );
  assert.equal(badGuests.status, 400);
});

test("guests and signed-in customers can book tables and see their own reservations", async () => {
  await seedUsers();
  await Table.create([
    { number: "T-01", seats: 2 },
    { number: "T-02", seats: 4 },
  ]);

  const startsAt = futureAt(30 * 60);
  startsAt.setSeconds(0, 0);

  const guestBooking = await reserve({
    name: "Guest Diner",
    guests: 2,
    startsAt,
    notes: "Window seat",
  });
  assert.equal(guestBooking.status, 201);
  const guestReservation = (await guestBooking.json()).data.reservation;
  assert.equal(guestReservation.status, "confirmed");
  assert.equal(guestReservation.table.number, "T-01");
  assert.equal(guestReservation.customer, null);
  assert.equal(guestReservation.notes, "Window seat");
  assert.equal(
    new Date(guestReservation.endsAt).getTime() - startsAt.getTime(),
    60 * 60_000,
  );

  // Same slot now uses the next fitting table.
  const second = await reserve({ name: "Second Diner", guests: 2, startsAt });
  assert.equal(second.status, 201);
  assert.equal((await second.json()).data.reservation.table.number, "T-02");

  // Both tables are busy at this time.
  const full = await reserve({ name: "Third Diner", guests: 2, startsAt });
  assert.equal(full.status, 409);
  assert.equal((await full.json()).message, "No table available for that time");

  // 75 minutes later the cleaning buffer has passed for T-01.
  const later = new Date(startsAt.getTime() + 75 * 60_000);
  assert.equal((await reserve({ name: "Later Diner", guests: 2, startsAt: later })).status, 201);

  const tooMany = await reserve({ name: "Big Party", guests: 20, startsAt: futureAt(40 * 60) });
  assert.equal(tooMany.status, 409);

  const invalid = await request("/api/v1/reservations", {
    method: "POST",
    body: { customerName: "A", phone: "1", guests: 0, startsAt: "nope" },
  });
  assert.equal(invalid.status, 400);

  const beforeInvalidToken = await Reservation.countDocuments({});
  const invalidTokenBooking = await request("/api/v1/reservations", {
    method: "POST",
    token: "not-a-valid-token",
    body: {
      customerName: "Expired User",
      phone: "+15550122222",
      guests: 2,
      startsAt: futureAt(45 * 60).toISOString(),
    },
  });
  assert.equal(invalidTokenBooking.status, 401);
  assert.equal(await Reservation.countDocuments({}), beforeInvalidToken);

  const customerToken = await loginToken("customer.res@example.com");
  const otherToken = await loginToken("customer2.res@example.com");

  const mine = await request("/api/v1/reservations/mine", { token: customerToken });
  assert.equal(mine.status, 200);
  assert.equal((await mine.json()).data.reservations.length, 0);

  const customerBooking = await reserve({
    token: customerToken,
    name: "Cara Customer",
    guests: 2,
    startsAt: futureAt(90 * 60),
  });
  assert.equal(customerBooking.status, 201);
  const own = (await customerBooking.json()).data.reservation;
  assert.ok(own.customer);

  const mineAfter = await request("/api/v1/reservations/mine", { token: customerToken });
  const mineList = (await mineAfter.json()).data.reservations;
  assert.equal(mineList.length, 1);
  assert.equal(mineList[0].id, own.id);
  assert.equal(mineList[0].table.number, "T-01");

  const otherMine = await request("/api/v1/reservations/mine", { token: otherToken });
  assert.equal((await otherMine.json()).data.reservations.length, 0);

  assert.equal((await request("/api/v1/reservations/mine")).status, 401);
});

test("storefront self-bookings link staff roles; admin-panel guest bookings stay unlinked", async () => {
  await seedUsers();
  await Table.create([
    { number: "T-01", seats: 4 },
    { number: "T-02", seats: 4 },
    { number: "T-03", seats: 4 },
  ]);

  const staffToken = await loginToken("staff.res@example.com");
  const adminToken = await loginToken("admin.res@example.com");
  const staff = await User.findOne({ email: "staff.res@example.com" });
  const admin = await User.findOne({ email: "admin.res@example.com" });

  const staffSelf = await reserve({
    token: staffToken,
    forSelf: true,
    name: "Sam Staffer",
    startsAt: futureAt(60 * 60),
  });
  assert.equal(staffSelf.status, 201);
  const staffReservation = (await staffSelf.json()).data.reservation;
  assert.equal(staffReservation.customer, staff._id.toString());

  const staffMine = await request("/api/v1/reservations/mine", { token: staffToken });
  assert.equal(staffMine.status, 200);
  const staffMineList = (await staffMine.json()).data.reservations;
  assert.equal(staffMineList.length, 1);
  assert.equal(staffMineList[0].id, staffReservation.id);

  // Admin panel "New Reservation" books on behalf of a guest and omits forSelf.
  const guestByAdmin = await reserve({
    token: adminToken,
    name: "Guest Of Admin",
    startsAt: futureAt(180 * 60),
  });
  assert.equal(guestByAdmin.status, 201);
  const guestReservation = (await guestByAdmin.json()).data.reservation;
  assert.equal(guestReservation.customer, null);

  const adminSelf = await reserve({
    token: adminToken,
    forSelf: true,
    name: "Ada Admin",
    startsAt: futureAt(300 * 60),
  });
  assert.equal(adminSelf.status, 201);
  const adminReservation = (await adminSelf.json()).data.reservation;
  assert.equal(adminReservation.customer, admin._id.toString());

  const adminMine = await request("/api/v1/reservations/mine", { token: adminToken });
  assert.equal(adminMine.status, 200);
  const adminMineList = (await adminMine.json()).data.reservations;
  assert.equal(adminMineList.length, 1);
  assert.equal(adminMineList[0].id, adminReservation.id);
});

test("concurrent bookings for one fitting table never double-book", async () => {
  await Table.create([{ number: "T-01", seats: 4 }]);
  const startsAt = futureAt(60 * 60);

  const attempts = await Promise.all(
    ["Racer One", "Racer Two", "Racer Three"].map((name) =>
      reserve({ name, guests: 2, startsAt }),
    ),
  );
  const statuses = attempts.map((response) => response.status).sort();
  assert.deepEqual(statuses, [201, 409, 409]);

  const count = await Reservation.countDocuments({});
  assert.equal(count, 1);

  const table = await Table.findOne({ number: "T-01" }).select(
    "+bookingLockId +bookingLockUntil",
  );
  assert.equal(table.bookingLockId, null);
  assert.equal(table.bookingLockUntil, null);
  assert.equal(table.bookingVersion, 1);
});

test("reservation list filters, role checks and status transitions are enforced", async () => {
  await seedUsers();
  const table = await Table.create({ number: "T-01", seats: 4 });
  await Table.create({ number: "T-02", seats: 4 });

  const staffToken = await loginToken("staff.res@example.com");
  const managerToken = await loginToken("manager.res@example.com");
  const customerToken = await loginToken("customer.res@example.com");

  const startsAt = futureAt(120 * 60);
  const created = await reserve({
    name: "Rahim Ahmed",
    phone: "+15553184490",
    guests: 4,
    startsAt,
  });
  const reservation = (await created.json()).data.reservation;

  await reserve({ name: "Sara Khan", phone: "+15557201982", guests: 2, startsAt });

  assert.equal((await request("/api/v1/reservations")).status, 401);
  assert.equal(
    (await request("/api/v1/reservations", { token: customerToken })).status,
    403,
  );
  assert.equal(
    (await request("/api/v1/reservations", { token: staffToken })).status,
    200,
  );
  assert.equal(
    (await request("/api/v1/reservations", { token: managerToken })).status,
    200,
  );

  const bySearch = await request(
    "/api/v1/reservations?search=Rahim&limit=10",
    { token: staffToken },
  );
  assert.equal((await bySearch.json()).data.reservations.length, 1);

  const byPhone = await request("/api/v1/reservations?search=7201982", {
    token: staffToken,
  });
  assert.equal((await byPhone.json()).data.reservations[0].customerName, "Sara Khan");

  const paged = await request("/api/v1/reservations?limit=1&page=1", { token: staffToken });
  const pagedBody = (await paged.json()).data;
  assert.equal(pagedBody.reservations.length, 1);
  assert.equal(pagedBody.pagination.total, 2);
  assert.equal(pagedBody.pagination.totalPages, 2);

  const descending = await request("/api/v1/reservations?sort=desc", { token: staffToken });
  const descList = (await descending.json()).data.reservations;
  assert.equal(descList[0].customerName, "Sara Khan");

  const fromFuture = new Date(startsAt.getTime() - 60_000).toISOString();
  const byDate = await request(
    `/api/v1/reservations?from=${encodeURIComponent(fromFuture)}`,
    { token: staffToken },
  );
  assert.equal((await byDate.json()).data.reservations.length, 2);

  const statusPath = `/api/v1/reservations/${reservation.id}/status`;

  assert.equal(
    (
      await request(statusPath, {
        method: "PATCH",
        token: customerToken,
        body: { status: "cancelled" },
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await request(statusPath, {
        method: "PATCH",
        token: staffToken,
        body: { status: "completed" },
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await request(statusPath, {
        method: "PATCH",
        token: staffToken,
        body: { status: "bogus" },
      })
    ).status,
    400,
  );

  const seated = await request(statusPath, {
    method: "PATCH",
    token: staffToken,
    body: { status: "seated" },
  });
  assert.equal(seated.status, 200);
  assert.equal((await seated.json()).data.reservation.status, "seated");

  const completed = await request(statusPath, {
    method: "PATCH",
    token: staffToken,
    body: { status: "completed" },
  });
  assert.equal(completed.status, 200);
  assert.equal((await completed.json()).data.reservation.status, "completed");

  const afterComplete = await request(statusPath, {
    method: "PATCH",
    token: staffToken,
    body: { status: "cancelled" },
  });
  assert.equal(afterComplete.status, 400);

  // Cancel a confirmed booking, then the freed slot can be booked again.
  const second = (await (
    await request("/api/v1/reservations?search=Sara", { token: staffToken })
  ).json()).data.reservations[0];

  const cancelled = await request(`/api/v1/reservations/${second.id}/status`, {
    method: "PATCH",
    token: staffToken,
    body: { status: "cancelled" },
  });
  assert.equal(cancelled.status, 200);
  const cancelledBody = (await cancelled.json()).data.reservation;
  assert.equal(cancelledBody.status, "cancelled");
  assert.ok(cancelledBody.cancelledAt);

  const rebook = await reserve({ name: "New Guest", guests: 4, startsAt });
  assert.equal(rebook.status, 201);

  // No-show requires 15 minutes after the start time.
  const upcoming = (await rebook.json()).data.reservation;
  const earlyNoShow = await request(`/api/v1/reservations/${upcoming.id}/status`, {
    method: "PATCH",
    token: staffToken,
    body: { status: "no-show" },
  });
  assert.equal(earlyNoShow.status, 400);

  const pastReservation = await Reservation.create({
    customerName: "Late Guest",
    phone: "+15550199999",
    guests: 2,
    table: table._id,
    startsAt: new Date(Date.now() - 20 * 60_000),
    durationMinutes: 60,
    status: "confirmed",
  });
  const lateNoShow = await request(`/api/v1/reservations/${pastReservation._id}/status`, {
    method: "PATCH",
    token: staffToken,
    body: { status: "no-show" },
  });
  assert.equal(lateNoShow.status, 200);
  assert.equal((await lateNoShow.json()).data.reservation.status, "no-show");

  assert.equal(
    (
      await request(`/api/v1/reservations/${new mongoose.Types.ObjectId()}/status`, {
        method: "PATCH",
        token: staffToken,
        body: { status: "seated" },
      })
    ).status,
    404,
  );
});

test("tables API lists floor plan and restricts writes by role", async () => {
  await seedUsers();
  const staffToken = await loginToken("staff.res@example.com");
  const managerToken = await loginToken("manager.res@example.com");
  const customerToken = await loginToken("customer.res@example.com");

  await Table.create([
    { number: "T-02", seats: 4, status: "occupied" },
    { number: "T-01", seats: 2 },
  ]);

  assert.equal((await request("/api/v1/tables")).status, 401);
  assert.equal(
    (await request("/api/v1/tables", { token: customerToken })).status,
    403,
  );

  const list = await request("/api/v1/tables", { token: staffToken });
  assert.equal(list.status, 200);
  const listBody = (await list.json()).data;
  assert.deepEqual(
    listBody.tables.map((table) => table.number),
    ["T-01", "T-02"],
  );
  assert.equal(listBody.pagination.total, 2);

  const filtered = await request("/api/v1/tables?status=occupied", { token: staffToken });
  assert.equal((await filtered.json()).data.tables.length, 1);

  const deniedCreate = await request("/api/v1/tables", {
    method: "POST",
    token: staffToken,
    body: { number: "T-09", seats: 4 },
  });
  assert.equal(deniedCreate.status, 403);

  const created = await request("/api/v1/tables", {
    method: "POST",
    token: managerToken,
    body: { number: "t-09", seats: 4 },
  });
  assert.equal(created.status, 201);
  assert.equal((await created.json()).data.table.number, "T-09");

  const duplicate = await request("/api/v1/tables", {
    method: "POST",
    token: managerToken,
    body: { number: "T-09", seats: 2 },
  });
  assert.equal(duplicate.status, 409);

  const invalid = await request("/api/v1/tables", {
    method: "POST",
    token: managerToken,
    body: { number: "T-10", seats: 0 },
  });
  assert.equal(invalid.status, 400);

  const table = await Table.findOne({ number: "T-01" });
  const patched = await request(`/api/v1/tables/${table._id}`, {
    method: "PATCH",
    token: staffToken,
    body: { status: "reserved" },
  });
  assert.equal(patched.status, 200);
  assert.equal((await patched.json()).data.table.status, "reserved");

  assert.equal(
    (
      await request(`/api/v1/tables/${table._id}`, {
        method: "PATCH",
        token: staffToken,
        body: { status: "broken" },
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await request(`/api/v1/tables/${new mongoose.Types.ObjectId()}`, {
        method: "PATCH",
        token: staffToken,
        body: { status: "occupied" },
      })
    ).status,
    404,
  );
});
