import { AppError } from "../common/index.js";
import { removeUploadedFile } from "../config/upload.js";

export const validate = (schema) => {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      if (req.file) removeUploadedFile(req.file);
      return next(
        new AppError(
          "Request validation failed",
          400,
          result.error.issues.map(({ path, message }) => ({ path, message })),
        ),
      );
    }
    req.body = result.data;
    return next();
  };
};

export const validateQuery = (schema) => {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      return next(
        new AppError(
          "Request validation failed",
          400,
          result.error.issues.map(({ path, message }) => ({ path, message })),
        ),
      );
    }
    req.validatedQuery = result.data;
    return next();
  };
};

export const errorHandler = (error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error?.name === "MulterError") {
    const message =
      error.code === "LIMIT_FILE_SIZE"
        ? "Image must be 5 MB or smaller"
        : "Image upload failed";
    return res.status(400).json({ success: false, message });
  }

  const candidateStatus = error.statusCode ?? error.status;
  const statusCode =
    Number.isInteger(candidateStatus) &&
    candidateStatus >= 400 &&
    candidateStatus <= 599
      ? candidateStatus
      : 500;

  if (statusCode >= 500) {
    console.error(error);
  }

  return res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? "Internal server error" : error.message,
    ...(error.details ? { errors: error.details } : {}),
  });
};