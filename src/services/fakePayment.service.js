import { randomBytes } from "node:crypto";
import { AppError } from "../common/index.js";

const DEFAULT_DELAY_MS = 400;
const DECLINE_SUFFIX = "0002";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function delayMs() {
  const configured = Number(process.env.FAKE_PAYMENT_DELAY_MS);
  if (Number.isFinite(configured) && configured >= 0) return configured;
  return DEFAULT_DELAY_MS;
}

function fakeReference(prefix) {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${randomBytes(4)
    .toString("hex")
    .toUpperCase()}`;
}

function isExpired(expiry) {
  const [monthPart, yearPart] = String(expiry).split("/");
  const month = Number(monthPart);
  const year = 2000 + Number(yearPart);
  if (!Number.isInteger(month) || !Number.isInteger(year)) return true;
  // A card is valid through the last day of its expiry month.
  const expiresAt = new Date(year, month, 0, 23, 59, 59, 999);
  return expiresAt.getTime() < Date.now();
}

export const fakeCashTransactionId = () => fakeReference("FAKE-CASH");

/**
 * Simulated payment gateway. No real network call is made and card details are
 * never stored or logged; only the resulting status and fake reference leave.
 * Test cards: 4242 4242 4242 4242 succeeds, 4000 0000 0000 0002 declines.
 */
export async function chargeFakePayment({ method, amount, card }) {
  void amount;
  await sleep(delayMs());

  if (method === "cash") {
    return { status: "pending", transactionId: "", paidAt: null };
  }

  if (method === "online") {
    return {
      status: "paid",
      transactionId: fakeReference("FAKE-ONL"),
      paidAt: new Date(),
    };
  }

  const digits = String(card?.cardNumber ?? "").replace(/\D/g, "");
  if (digits.length < 13 || digits.length > 19) {
    throw new AppError("Enter a valid card number", 400);
  }
  if (isExpired(card?.expiry)) {
    throw new AppError("Payment declined by fake processor: card is expired", 402);
  }
  if (digits.endsWith(DECLINE_SUFFIX)) {
    throw new AppError(
      "Payment declined by fake processor. Try test card 4242 4242 4242 4242.",
      402,
    );
  }

  return {
    status: "paid",
    transactionId: fakeReference("FAKE-CARD"),
    paidAt: new Date(),
  };
}

export async function refundFakePayment({ transactionId, amount }) {
  void transactionId;
  void amount;
  await sleep(delayMs());
  return {
    refundId: fakeReference("FAKE-REF"),
    refundedAt: new Date(),
  };
}
