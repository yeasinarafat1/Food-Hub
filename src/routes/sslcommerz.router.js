import express from "express";
import { validate } from "../middlewares/index.js";
import { authenticate } from "../middlewares/auth.js";
import {
  handleSslCommerzCancel,
  handleSslCommerzFail,
  handleSslCommerzIpn,
  handleSslCommerzSuccess,
  initSslCommerz,
} from "../controllers/sslcommerz.controller.js";
import { initSslCommerzSchema } from "../validationSchema/sslcommerz.schema.js";

const router = express.Router();

router.post("/init", authenticate, validate(initSslCommerzSchema), initSslCommerz);
router.post("/success", handleSslCommerzSuccess);
router.post("/fail", handleSslCommerzFail);
router.post("/cancel", handleSslCommerzCancel);
router.post("/ipn", handleSslCommerzIpn);

export default router;
