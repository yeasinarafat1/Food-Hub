import dotenv from "dotenv";
import mongoose from "mongoose";
import { pathToFileURL } from "node:url";
import { connectDatabase } from "../config/database.js";
import Table from "../models/Table.js";

dotenv.config({ quiet: true });

const SEED_TABLES = [
  { number: "T-01", seats: 4 },
  { number: "T-02", seats: 2 },
  { number: "T-03", seats: 4 },
  { number: "T-04", seats: 6 },
  { number: "T-05", seats: 2 },
  { number: "T-06", seats: 4 },
  { number: "T-07", seats: 8 },
  { number: "T-08", seats: 4 },
];

export async function seedTables() {
  for (const table of SEED_TABLES) {
    await Table.findOneAndUpdate(
      { number: table.number },
      {
        $setOnInsert: {
          number: table.number,
          seats: table.seats,
          status: "available",
          isActive: true,
        },
      },
      { returnDocument: "after", upsert: true, setDefaultsOnInsert: true },
    );
  }

  return { tables: SEED_TABLES.length };
}

const isDirectRun =
  Boolean(process.argv[1]) && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  try {
    await connectDatabase();
    const result = await seedTables();
    console.log(`Tables seeded: ${result.tables} tables`);
    await mongoose.disconnect();
  } catch (error) {
    console.error(`Tables seed failed: ${error.message}`);
    process.exitCode = 1;
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}
