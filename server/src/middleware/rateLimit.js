import { rateLimit } from "express-rate-limit";

const handler = (message) => (_req, res) => res.status(429).json({ message });

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  handler: handler("Too many login attempts. Please wait 15 minutes and try again."),
});

export const enquiryLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: handler("Too many enquiries from this device. Please call or WhatsApp instead."),
});

export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: handler("Too many requests. Please slow down."),
});
