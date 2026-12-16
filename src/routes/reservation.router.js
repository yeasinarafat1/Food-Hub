import express from "express";
import { validate, validateQuery } from "../middlewares/index.js";
import {
  authenticate,
  authorize,
  optionalAuthenticate,
} from "../middlewares/auth.js";
import {
  checkAvailability,
  createReservation,
  listMyReservations,
  listReservations,
  updateReservationStatus,
} from "../controllers/reservation.controller.js";
import {
  availabilityQuerySchema,
  createReservationSchema,
  listReservationsQuerySchema,
  updateReservationStatusSchema,
} from "../validationSchema/reservation.schema.js";

const router = express.Router();

router.get("/availability", validateQuery(availabilityQuerySchema), checkAvailability);
router.post(
  "/",
  optionalAuthenticate,
  validate(createReservationSchema),
  createReservation,
);
router.get("/mine", authenticate, listMyReservations);
router.get(
  "/",
  authenticate,
  authorize("staff", "manager", "admin"),
  validateQuery(listReservationsQuerySchema),
  listReservations,
);
router.patch(
  "/:id/status",
  authenticate,
  authorize("staff", "manager", "admin"),
  validate(updateReservationStatusSchema),
  updateReservationStatus,
);

export default router;
