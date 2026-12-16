import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { Admin } from "../models/Admin.js";
import { HttpError } from "../utils/httpError.js";

export const COOKIE_NAME = "as_admin";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // stay logged in for 7 days

const cookieOptions = () => ({
  httpOnly: true,
  secure: env.isProd || env.cookieSameSite === "none",
  sameSite: env.cookieSameSite === "none" ? "none" : env.cookieSameSite === "strict" ? "strict" : "lax",
  path: "/",
});

export function setAuthCookie(res, admin) {
  const token = jwt.sign({ sub: admin.id, v: admin.tokenVersion }, env.jwtSecret, {
    expiresIn: Math.floor(MAX_AGE_MS / 1000),
  });
  res.cookie(COOKIE_NAME, token, { ...cookieOptions(), maxAge: MAX_AGE_MS });
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions());
}

export async function requireAuth(req, _res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) throw new HttpError(401, "Please log in.");
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new HttpError(401, "Your login has expired. Please log in again.");
  }
  const admin = await Admin.findById(payload.sub);
  if (!admin || admin.tokenVersion !== payload.v) throw new HttpError(401, "Please log in again.");
  req.admin = admin;
  next();
}
