import express from "express";
import { validate, validateQuery } from "../middlewares/index.js";
import { authenticate, authorize } from "../middlewares/auth.js";
import { listUsers, updateUser } from "../controllers/user.controller.js";
import {
  listUsersQuerySchema,
  updateUserSchema,
} from "../validationSchema/user.schema.js";

const router = express.Router();

router.use(authenticate, authorize("admin"));

router.get("/", validateQuery(listUsersQuerySchema), listUsers);
router.patch("/:id", validate(updateUserSchema), updateUser);

export default router;
