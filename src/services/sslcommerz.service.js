import { randomBytes } from "node:crypto";
import { AppError } from "../common/index.js";
import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import { createPendingOrderForGateway } from "./order.service.js";

const SANDBOX_BASE_URL = "https://sandbox.sslcommerz.com";
const LIVE_BASE_URL = "https://securepay.sslcommerz.com";

let httpClient = (...args) => fetch(...args);

/** Allows tests to stub SSLCommerz HTTP calls without touching the network. */
export function setSslCommerzFetch(customFetch) {
  httpClient = customFetch ?? ((...args) => fetch(...args));
}

function getConfig() {
  const storeId = (process.env.SSLCOMMERZ_STORE_ID ?? "").trim();
  const storePasswd = (process.env.SSLCOMMERZ_STORE_PASSWD ?? "").trim();
  const isLive = String(process.env.SSLCOMMERZ_IS_LIVE ?? "false").toLowerCase() === "true";
  const serverPublicUrl = (process.env.SERVER_PUBLIC_URL || `http://localhost:${process.env.PORT || 5001}`).replace(
    /\/+$/,
    "",
  );
  const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, "");

  return {
    storeId,
    storePasswd,
    baseUrl: isLive ? LIVE_BASE_URL : SANDBOX_BASE_URL,
    serverPublicUrl,
    clientUrl,
  };
}

function generateTranId() {
  const randomPart = randomBytes(3).toString("hex").toUpperCase();
  return `TXN_${Date.now()}_${randomPart}`;
}

export function buildClientResultUrl({ status, orderNumber = "", tranId = "" }) {
  const { clientUrl } = getConfig();
  const params = new URLSearchParams({ status });
  if (orderNumber) params.set("order", orderNumber);
  if (tranId) params.set("tran_id", tranId);
  return `${clientUrl}/payment/result?${params.toString()}`;
}

async function initSession(formFields) {
  const { baseUrl } = getConfig();
  const body = new URLSearchParams(formFields);
  const response = await httpClient(`${baseUrl}/gwprocess/v4/api.php`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  if (!response.ok) {
    throw new AppError("Payment gateway is temporarily unavailable", 502);
  }

  const data = await response.json();
  if (data?.status !== "SUCCESS" || !data?.GatewayPageURL) {
    throw new AppError(
      data?.failedreason || "Could not start SSLCommerz payment session",
      502,
    );
  }

  return {
    gatewayUrl: data.GatewayPageURL,
    sessionKey: data.sessionkey ?? "",
  };
}

async function validateTransaction(valId) {
  const { baseUrl, storeId, storePasswd } = getConfig();
  const params = new URLSearchParams({
    val_id: valId,
    store_id: storeId,
    store_passwd: storePasswd,
    format: "json",
  });

  const response = await httpClient(
    `${baseUrl}/validator/api/validationserverAPI.php?${params.toString()}`,
    { method: "GET" },
  );

  if (!response.ok) {
    throw new AppError("Could not validate transaction with SSLCommerz", 502);
  }

  return response.json();
}

export async function initSslCommerzOrderPayment({ data, user }) {
  const { storeId, storePasswd, serverPublicUrl } = getConfig();
  if (!storeId || !storePasswd) {
    throw new AppError(
      "SSLCommerz is not configured. Set SSLCOMMERZ_STORE_ID and SSLCOMMERZ_STORE_PASSWD in .env.",
      503,
    );
  }

  const tranId = generateTranId();
  const { order, orderDoc } = await createPendingOrderForGateway({
    data,
    user,
    method: "online",
    transactionId: tranId,
  });

  const paymentDoc = await Payment.create({
    order: orderDoc._id,
    orderNumber: orderDoc.orderNumber,
    customer: user.id,
    customerName: orderDoc.customerName,
    customerEmail: orderDoc.customerEmail,
    customerPhone: orderDoc.customerPhone,
    provider: "sslcommerz",
    method: "online",
    status: "pending",
    amount: orderDoc.total,
    currency: "BDT",
    transactionId: tranId,
  });

  const callbackBase = `${serverPublicUrl}/api/v1/payments/sslcommerz`;
  const productName =
    orderDoc.items
      .map((item) => item.name)
      .join(", ")
      .slice(0, 250) || `FoodHub Order ${orderDoc.orderNumber}`;

  const payload = {
    store_id: storeId,
    store_passwd: storePasswd,
    total_amount: (orderDoc.total / 100).toFixed(2),
    currency: "BDT",
    tran_id: tranId,
    success_url: `${callbackBase}/success`,
    fail_url: `${callbackBase}/fail`,
    cancel_url: `${callbackBase}/cancel`,
    ipn_url: `${callbackBase}/ipn`,
    cus_name: orderDoc.customerName,
    cus_email: orderDoc.customerEmail || "customer@foodhub.local",
    cus_add1: orderDoc.deliveryAddress?.street || "Dine-In",
    cus_city: orderDoc.deliveryAddress?.city || "Dhaka",
    cus_postcode: "1000",
    cus_country: "Bangladesh",
    cus_phone: orderDoc.customerPhone,
    shipping_method: "NO",
    product_name: productName,
    product_category: "Food & Beverage",
    product_profile: "general",
  };

  try {
    const { gatewayUrl } = await initSession(payload);
    return {
      order,
      payment: {
        id: paymentDoc._id.toString(),
        transactionId: tranId,
        amount: paymentDoc.amount,
        currency: paymentDoc.currency,
        status: paymentDoc.status,
      },
      gatewayUrl,
    };
  } catch (error) {
    // Clean up pending records so failed gateway init leaves no orphan orders.
    await Promise.all([
      Payment.deleteOne({ _id: paymentDoc._id }),
      Order.deleteOne({ _id: orderDoc._id }),
    ]);
    throw error;
  }
}

export async function verifyAndCompletePayment({ tranId, valId }) {
  if (!tranId || !valId) {
    return { verified: false, orderNumber: "" };
  }

  const payment = await Payment.findOne({ transactionId: tranId });
  if (!payment) {
    return { verified: false, orderNumber: "" };
  }

  if (payment.status === "paid") {
    return { verified: true, orderNumber: payment.orderNumber, tranId };
  }

  const order = await Order.findById(payment.order);
  if (!order) {
    return { verified: false, orderNumber: payment.orderNumber };
  }

  let validation;
  try {
    validation = await validateTransaction(valId);
  } catch {
    return { verified: false, orderNumber: order.orderNumber };
  }

  const validStatus = validation?.status === "VALID" || validation?.status === "VALIDATED";
  const sameTran = validation?.tran_id === tranId;
  const sameCurrency = (validation?.currency || "BDT").toUpperCase() === "BDT";
  const validatedPoisha = Math.round(Number(validation?.amount) * 100);
  const sameAmount = Number.isInteger(validatedPoisha) && validatedPoisha === order.total;

  if (!validStatus || !sameTran || !sameCurrency || !sameAmount) {
    return { verified: false, orderNumber: order.orderNumber };
  }

  const now = new Date();
  payment.status = "paid";
  payment.valId = String(valId);
  payment.bankTranId = String(validation?.bank_tran_id ?? "");
  payment.cardType = String(validation?.card_type ?? "");
  payment.cardBrand = String(validation?.card_brand ?? "");
  payment.paidAt = now;
  await payment.save();

  order.payment.status = "paid";
  order.payment.paidAt = now;
  if (order.status === "pending") {
    order.status = "confirmed";
    order.statusHistory.push({ status: "confirmed", changedAt: now });
  }
  await order.save();

  return { verified: true, orderNumber: order.orderNumber, tranId };
}

export async function markGatewayPaymentFailedOrCancelled({ tranId, outcome }) {
  if (!tranId) {
    return { orderNumber: "" };
  }

  const payment = await Payment.findOne({ transactionId: tranId });
  if (!payment) {
    return { orderNumber: "" };
  }

  if (payment.status === "paid") {
    return { orderNumber: payment.orderNumber };
  }

  payment.status = outcome === "cancelled" ? "cancelled" : "failed";
  await payment.save();

  const order = await Order.findById(payment.order);
  if (order && order.status === "pending" && order.payment.status === "pending") {
    order.status = "cancelled";
    order.statusHistory.push({ status: "cancelled", changedAt: new Date() });
    await order.save();
  }

  return { orderNumber: payment.orderNumber };
}
