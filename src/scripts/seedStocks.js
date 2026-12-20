import dotenv from "dotenv";
import mongoose from "mongoose";
import { connectDatabase } from "../config/database.js";
import Ingredient from "../models/Ingredient.js";
import Stock from "../models/Stock.js";

dotenv.config();

const STARTER_STOCKS = [
  { name: "Basmati Rice", unit: "kg", quantity: 5, lowStockThreshold: 10 },
  { name: "Fresh Basil", unit: "kg", quantity: 1.2, lowStockThreshold: 2 },
  { name: "Heavy Cream", unit: "L", quantity: 3, lowStockThreshold: 5 },
  { name: "Sourdough Buns", unit: "pcs", quantity: 12, lowStockThreshold: 20 },
  { name: "Olive Oil", unit: "L", quantity: 14, lowStockThreshold: 4 },
  { name: "Chicken Breast", unit: "kg", quantity: 18, lowStockThreshold: 6 },
  { name: "Parmesan Cheese", unit: "kg", quantity: 0, lowStockThreshold: 2 },
  { name: "Roma Tomatoes", unit: "kg", quantity: 9.5, lowStockThreshold: 4 },
];

async function seedStocks() {
  await connectDatabase();

  let ingredientsCreated = 0;
  let stocksCreated = 0;

  for (const item of STARTER_STOCKS) {
    let ingredient = await Ingredient.findOne({ name: item.name });
    if (!ingredient) {
      ingredient = await Ingredient.create({
        name: item.name,
        unit: item.unit,
        isActive: true,
      });
      ingredientsCreated += 1;
    }

    const existingStock = await Stock.findOne({ ingredient: ingredient._id });
    if (!existingStock) {
      await Stock.create({
        ingredient: ingredient._id,
        quantity: item.quantity,
        lowStockThreshold: item.lowStockThreshold,
      });
      stocksCreated += 1;
    }
  }

  console.log(
    `Seed complete: ${ingredientsCreated} ingredients created, ${stocksCreated} stock records created.`,
  );
}

seedStocks()
  .catch((error) => {
    console.error("Failed to seed stocks:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState === 1) {
      await mongoose.disconnect();
    }
  });
