import bcrypt from "bcryptjs";
import { Router } from "express";
import { Admin } from "../models/Admin.js";
import { clearAuthCookie, requireAuth, setAuthCookie } from "../middleware/auth.js";
import { loginLimiter } from "../middleware/rateLimit.js";
import { validate } from "../middleware/validate.js";
import { changePasswordInput, loginInput } from "../validation/schemas.js";
import { HttpError } from "../utils/httpError.js";

const router = Router();
// Used when the email is unknown, so both cases take the same time.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

router.post("/login", loginLimiter, validate(loginInput), async (req, res) => {
  const { email, password } = req.body;
  const admin = await Admin.findOne({ email });
  const ok = await bcrypt.compare(password, admin ? admin.passwordHash : DUMMY_HASH);
  if (!admin || !ok) throw new HttpError(401, "Wrong email or password.");
  setAuthCookie(res, admin);
  res.json({ email: admin.email });
});

router.post("/logout", (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ email: req.admin.email });
});

router.post("/change-password", requireAuth, validate(changePasswordInput), async (req, res) => {
  const admin = req.admin;
  if (!(await admin.checkPassword(req.body.currentPassword))) {
    throw new HttpError(400, "Your current password is not correct.");
  }
  await admin.setPassword(req.body.newPassword);
  admin.tokenVersion += 1; // log out every other device
  await admin.save();
  setAuthCookie(res, admin);
  res.json({ ok: true });
});

export default router;
