import dotenv from "dotenv";
import mongoose from "mongoose";
import { pathToFileURL } from "node:url";
import { connectDatabase } from "../config/database.js";
import Category from "../models/Category.js";
import FoodItem from "../models/FoodItem.js";

dotenv.config({ quiet: true });

const SEED_CATEGORIES = [
  {
    name: "Burgers",
    description: "Brioche burgers, crispy chicken, and hand-cut fries",
    icon: "lunch_dining",
    sortOrder: 1,
  },
  {
    name: "Pizza",
    description: "Wood-fired artisan sourdough pizzas",
    icon: "local_pizza",
    sortOrder: 2,
  },
  {
    name: "Pasta & Mains",
    description: "Fresh pasta, steaks, and signature bowls",
    icon: "dinner_dining",
    sortOrder: 3,
  },
  {
    name: "Drinks",
    description: "Matcha lattes, cold-pressed juices, and mocktails",
    icon: "local_cafe",
    sortOrder: 4,
  },
  {
    name: "Desserts",
    description: "House-baked cakes and seasonal sweets",
    icon: "cake",
    sortOrder: 5,
  },
];

const SEED_ITEMS = [
  {
    name: "Crispy Chicken Burger",
    description: "Buttermilk-fried chicken, brioche bun, pickles and house slaw.",
    category: "Burgers",
    price: 1400,
    available: true,
    featured: true,
  },
  {
    name: "Pizza Margherita",
    description: "Wood-fired sourdough base, San Marzano tomato, fior di latte.",
    category: "Pizza",
    price: 1800,
    discountPrice: 1600,
    available: true,
    featured: true,
  },
  {
    name: "Sea Salt French Fries",
    description: "Hand-cut, twice fried, finished with flaked sea salt.",
    category: "Burgers",
    price: 600,
    available: true,
    featured: false,
  },
  {
    name: "Grilled Caesar Salad",
    description: "Charred cos, anchovy dressing, parmesan crumb.",
    category: "Pasta & Mains",
    price: 1500,
    available: true,
    featured: false,
  },
  {
    name: "Grilled Ribeye Steak",
    description: "12oz dry-aged ribeye, rosemary butter, roasted garlic.",
    category: "Pasta & Mains",
    price: 3200,
    available: true,
    featured: true,
  },
  {
    name: "Spaghetti Carbonara",
    description: "Guanciale, pecorino, black pepper, free-range egg yolk.",
    category: "Pasta & Mains",
    price: 1900,
    available: false,
    featured: false,
  },
  {
    name: "Iced Matcha Latte",
    description: "Ceremonial matcha shaken with oat milk over ice.",
    category: "Drinks",
    price: 650,
    available: true,
    featured: false,
  },
  {
    name: "Chocolate Lava Cake",
    description: "Warm dark chocolate cake, vanilla bean ice cream.",
    category: "Desserts",
    price: 950,
    available: true,
    featured: true,
  },
];

export async function seedMenu() {
  const categoryIds = new Map();

  for (const category of SEED_CATEGORIES) {
    const saved = await Category.findOneAndUpdate(
      { name: category.name },
      { $set: { ...category, isActive: true } },
      { returnDocument: "after", upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
    categoryIds.set(saved.name, saved._id);
  }

  for (const item of SEED_ITEMS) {
    await FoodItem.findOneAndUpdate(
      { name: item.name },
      {
        $set: {
          description: item.description,
          category: categoryIds.get(item.category),
          price: item.price,
          discountPrice: item.discountPrice ?? null,
          available: item.available,
          featured: item.featured,
        },
        $setOnInsert: { imageUrl: "" },
      },
      { returnDocument: "after", upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
  }

  return { categories: SEED_CATEGORIES.length, items: SEED_ITEMS.length };
}

const isDirectRun =
  Boolean(process.argv[1]) && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  try {
    await connectDatabase();
    const result = await seedMenu();
    console.log(`Menu seeded: ${result.categories} categories, ${result.items} items`);
    await mongoose.disconnect();
  } catch (error) {
    console.error(`Menu seed failed: ${error.message}`);
    process.exitCode = 1;
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}
