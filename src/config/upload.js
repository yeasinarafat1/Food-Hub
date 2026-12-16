import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import multer from "multer";
import { AppError } from "../common/index.js";

dotenv.config({ quiet: true });

export const UPLOAD_ROOT = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.resolve(process.cwd(), "uploads");
export const FOOD_UPLOAD_DIR = path.join(UPLOAD_ROOT, "food");
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const MIME_EXTENSIONS = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

fs.mkdirSync(FOOD_UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination(req, file, cb) {
    fs.mkdirSync(FOOD_UPLOAD_DIR, { recursive: true });
    cb(null, FOOD_UPLOAD_DIR);
  },
  filename(req, file, cb) {
    cb(null, `${crypto.randomUUID()}${MIME_EXTENSIONS[file.mimetype]}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (!MIME_EXTENSIONS[file.mimetype]) {
    cb(new AppError("Only JPEG, PNG or WebP images are allowed", 400));
    return;
  }
  cb(null, true);
};

export const uploadFoodImage = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
}).single("image");

export const imageUrlForFile = (file) => `/uploads/food/${file.filename}`;

export function removeUploadedFile(fileOrUrl) {
  let filename;

  if (typeof fileOrUrl === "string") {
    if (!fileOrUrl.startsWith("/uploads/food/")) return;
    filename = path.basename(fileOrUrl);
  } else if (fileOrUrl?.filename) {
    filename = path.basename(fileOrUrl.filename);
  }

  if (!filename) return;

  const target = path.join(FOOD_UPLOAD_DIR, filename);
  if (!target.startsWith(`${FOOD_UPLOAD_DIR}${path.sep}`)) return;

  fs.rmSync(target, { force: true });
}
