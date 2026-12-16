import multer from "multer";
import { ZodError } from "zod";
import { HttpError } from "../utils/httpError.js";

export function notFoundHandler(_req, res) {
  res.status(404).json({ message: "Not found." });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    const first = err.issues[0];
    return res.status(400).json({
      message: first?.message || "Please check the form.",
      errors: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    });
  }
  if (err instanceof HttpError) return res.status(err.status).json({ message: err.message });
  if (err instanceof multer.MulterError) {
    const msg = err.code === "LIMIT_FILE_SIZE" ? "That file is too large." : "Upload failed. Please try another file.";
    return res.status(err.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({ message: msg });
  }
  if (err?.type === "entity.parse.failed") return res.status(400).json({ message: "Invalid request." });
  if (err?.type === "entity.too.large") return res.status(413).json({ message: "Request is too large." });
  if (err?.name === "CastError") return res.status(400).json({ message: "Invalid id." });
  if (err?.name === "ValidationError") {
    const first = Object.values(err.errors || {})[0];
    return res.status(400).json({ message: first?.message || "Please check the form." });
  }
  if (err?.code === 11000) return res.status(409).json({ message: "That already exists." });
  if (err?.message === "Not allowed by CORS") return res.status(403).json({ message: "Not allowed." });

  console.error(err);
  res.status(500).json({ message: "Something went wrong on the server. Please try again." });
}
