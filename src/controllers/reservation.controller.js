import {
  checkAvailability as checkAvailabilityService,
  createReservation as createReservationService,
  listMine as listMineService,
  listReservations as listReservationsService,
  updateReservationStatus as updateReservationStatusService,
} from "../services/reservation.service.js";

export const checkAvailability = async (req, res) => {
  const result = await checkAvailabilityService(req.validatedQuery);

  res.status(200).json({ success: true, data: result });
};

export const createReservation = async (req, res) => {
  const attachCustomer =
    Boolean(req.user) &&
    (req.user.role === "customer" || req.body.forSelf === true);
  const reservation = await createReservationService({
    data: req.body,
    // Staff booking on behalf of a guest in the admin panel omits forSelf and
    // must not attach their own account.
    customerId: attachCustomer ? req.user.id : null,
  });

  res.status(201).json({
    success: true,
    message: "Reservation confirmed",
    data: { reservation },
  });
};

export const listMyReservations = async (req, res) => {
  const result = await listMineService(req.user.id);

  res.status(200).json({ success: true, data: result });
};

export const listReservations = async (req, res) => {
  const result = await listReservationsService(req.validatedQuery);

  res.status(200).json({ success: true, data: result });
};

export const updateReservationStatus = async (req, res) => {
  const reservation = await updateReservationStatusService(
    req.params.id,
    req.body.status,
  );

  res.status(200).json({
    success: true,
    message: "Reservation status updated",
    data: { reservation },
  });
};
