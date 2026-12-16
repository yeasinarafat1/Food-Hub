import bcrypt from "bcrypt";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { pathToFileURL } from "node:url";
import { connectDatabase } from "../config/database.js";
import Session from "../models/Session.js";
import User from "../models/User.js";
import { registerSchema } from "../validationSchema/auth.schema.js";

dotenv.config({ quiet: true });

const BCRYPT_ROUNDS = 12;

function readAdminEnv() {
  const result = registerSchema.safeParse({
    first_name: process.env.ADMIN_FIRST_NAME ?? "",
    last_name: process.env.ADMIN_LAST_NAME ?? "",
    email: process.env.ADMIN_EMAIL ?? "",
    phone_number: process.env.ADMIN_PHONE_NUMBER ?? "",
    password: process.env.ADMIN_PASSWORD ?? "",
  });

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid admin env values (${details})`);
  }

  return result.data;
}

export async function seedAdmin() {
  const data = readAdminEnv();
  const passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS);

  const user = await User.findOneAndUpdate(
    { email: data.email },
    {
      $set: {
        first_name: data.first_name,
        last_name: data.last_name,
        email: data.email,
        phone_number: data.phone_number,
        passwordHash,
        role: "admin",
        isActive: true,
      },
    },
    { returnDocument: "after", upsert: true, runValidators: true, setDefaultsOnInsert: true },
  );

  await Session.updateMany(
    { user: user._id, revokedAt: null },
    { revokedAt: new Date() },
  );

  return user;
}

const isDirectRun =
  Boolean(process.argv[1]) && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  try {
    await connectDatabase();
    const admin = await seedAdmin();
    console.log(`Admin seeded: ${admin.email}`);
    await mongoose.disconnect();
  } catch (error) {
    console.error(`Admin seed failed: ${error.message}`);
    process.exitCode = 1;
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}
