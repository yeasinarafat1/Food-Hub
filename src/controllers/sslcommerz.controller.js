import {
  buildClientResultUrl,
  initSslCommerzOrderPayment,
  markGatewayPaymentFailedOrCancelled,
  verifyAndCompletePayment,
} from "../services/sslcommerz.service.js";

export const initSslCommerz = async (req, res) => {
  const result = await initSslCommerzOrderPayment({
    data: req.body,
    user: req.user,
  });

  res.status(201).json({
    success: true,
    message: "SSLCommerz payment session created",
    data: result,
  });
};

export const handleSslCommerzSuccess = async (req, res) => {
  const tranId = String(req.body?.tran_id ?? req.query?.tran_id ?? "").trim();
  const valId = String(req.body?.val_id ?? req.query?.val_id ?? "").trim();

  const { verified, orderNumber } = await verifyAndCompletePayment({ tranId, valId });
  const redirectUrl = buildClientResultUrl({
    status: verified ? "success" : "failed",
    orderNumber,
    tranId,
  });

  res.redirect(302, redirectUrl);
};

export const handleSslCommerzFail = async (req, res) => {
  const tranId = String(req.body?.tran_id ?? req.query?.tran_id ?? "").trim();
  const { orderNumber } = await markGatewayPaymentFailedOrCancelled({
    tranId,
    outcome: "failed",
  });

  res.redirect(
    302,
    buildClientResultUrl({ status: "failed", orderNumber, tranId }),
  );
};

export const handleSslCommerzCancel = async (req, res) => {
  const tranId = String(req.body?.tran_id ?? req.query?.tran_id ?? "").trim();
  const { orderNumber } = await markGatewayPaymentFailedOrCancelled({
    tranId,
    outcome: "cancelled",
  });

  res.redirect(
    302,
    buildClientResultUrl({ status: "cancelled", orderNumber, tranId }),
  );
};

export const handleSslCommerzIpn = async (req, res) => {
  const tranId = String(req.body?.tran_id ?? "").trim();
  const valId = String(req.body?.val_id ?? "").trim();
  const status = String(req.body?.status ?? "").toUpperCase();

  if (status === "VALID" || status === "VALIDATED") {
    await verifyAndCompletePayment({ tranId, valId });
  } else if (status === "FAILED") {
    await markGatewayPaymentFailedOrCancelled({ tranId, outcome: "failed" });
  } else if (status === "CANCELLED") {
    await markGatewayPaymentFailedOrCancelled({ tranId, outcome: "cancelled" });
  }

  res.status(200).json({ success: true });
};
