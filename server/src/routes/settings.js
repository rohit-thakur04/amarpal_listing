import { Router } from "express";
import { Settings } from "../models/Settings.js";
import { validate } from "../middleware/validate.js";
import { settingsInput } from "../validation/schemas.js";

const clean = (doc) => {
  const { _id, __v, key, createdAt, ...rest } = doc.toObject();
  return rest;
};

export const publicSettings = Router();
publicSettings.get("/", async (_req, res) => {
  res.set("Cache-Control", "no-cache");
  res.json(clean(await Settings.get()));
});

export const adminSettings = Router();
adminSettings.get("/", async (_req, res) => {
  res.json(clean(await Settings.get()));
});
adminSettings.put("/", validate(settingsInput), async (req, res) => {
  const settings = await Settings.get();
  settings.set(req.body);
  await settings.save();
  res.json(clean(settings));
});
