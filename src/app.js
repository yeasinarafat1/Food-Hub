import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import authRouter from "./routes/auth.router.js";
import userRouter from "./routes/user.router.js";
import categoryRouter from "./routes/category.router.js";
import foodItemRouter from "./routes/foodItem.router.js";
import tableRouter from "./routes/table.router.js";
import reservationRouter from "./routes/reservation.router.js";
import orderRouter from "./routes/order.router.js";
import customerRouter from "./routes/customer.router.js";
import paymentRouter from "./routes/payment.router.js";
import sslcommerzRouter from "./routes/sslcommerz.router.js";
import expenseRouter from "./routes/expense.router.js";
import ingredientRouter from "./routes/ingredient.router.js";
import stockRouter from "./routes/stock.router.js";
import { UPLOAD_ROOT } from "./config/upload.js";
import { AppError } from "./common/index.js";
import { errorHandler } from "./middlewares/index.js";

dotenv.config();

const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const app = express();

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get("/", (req, res) => {
  res.status(200).json({ success: true, message: "hello world" });
});

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/users", userRouter);
app.use("/api/v1/categories", categoryRouter);
app.use("/api/v1/food-items", foodItemRouter);
app.use("/api/v1/tables", tableRouter);
app.use("/api/v1/reservations", reservationRouter);
app.use("/api/v1/orders", orderRouter);
app.use("/api/v1/customers", customerRouter);
app.use("/api/v1/payments/sslcommerz", sslcommerzRouter);
app.use("/api/v1/payments", paymentRouter);
app.use("/api/v1/expenses", expenseRouter);
app.use("/api/v1/ingredients", ingredientRouter);
app.use("/api/v1/stocks", stockRouter);
app.use("/uploads", express.static(UPLOAD_ROOT));

app.use((req, res, next) => {
  return next(new AppError("Route not found", 404));
});

app.use(errorHandler);

export default app;
