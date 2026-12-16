import { unlink } from "node:fs/promises";
import os from "node:os";
import { Router } from "express";
import multer from "multer";
import { Project } from "../models/Project.js";
import { validate } from "../middleware/validate.js";
import { deleteFile, directUploadSignature, isOwnPublicId, storeFile } from "../services/storage.js";
import { UPLOAD_RULES, sniffFile } from "../utils/fileType.js";
import { HttpError } from "../utils/httpError.js";
import { uploadKindInput } from "../validation/schemas.js";

const router = Router();

const upload = multer({
  dest: os.tmpdir(),
  limits: { fileSize: UPLOAD_RULES.video.maxBytes, files: 1, fields: 5 },
});

// POST /api/admin/upload   (multipart form: kind=image|video|pdf, file=<file>)
router.post("/", upload.single("file"), async (req, res) => {
  const file = req.file;
  try {
    const { kind } = uploadKindInput.parse(req.body || {});
    if (!file) throw new HttpError(400, "Please choose a file.");
    const rule = UPLOAD_RULES[kind];
    if (file.size > rule.maxBytes) {
      throw new HttpError(413, `That file is too large. Maximum is ${Math.round(rule.maxBytes / 1024 / 1024)} MB.`);
    }
    const detected = await sniffFile(file.path);
    if (!rule.mimes.includes(file.mimetype) || !detected || detected.kind !== kind) {
      throw new HttpError(415, `Please choose a ${rule.label} file.`);
    }
    const stored = await storeFile(file.path, { kind, ext: detected.ext });
    res.status(201).json(stored);
  } finally {
    if (file) await unlink(file.path).catch(() => {});
  }
});

// POST /api/admin/upload/signature  { kind } → lets the browser send big files straight to Cloudinary
router.post("/signature", validate(uploadKindInput), (req, res) => {
  const sig = directUploadSignature(req.body.kind);
  if (!sig) return res.json({ direct: false });
  res.json({ direct: true, ...sig });
});

// DELETE /api/admin/upload/:publicId?type=image|video|raw
router.delete("/:publicId", async (req, res) => {
  const publicId = String(req.params.publicId);
  const type = ["image", "video", "raw"].includes(req.query.type) ? req.query.type : "image";
  if (!isOwnPublicId(publicId) || publicId.includes("..")) throw new HttpError(400, "Unknown file.");
  // Never delete a file a saved project still uses.
  const inUse = await Project.exists({
    $or: [
      { "coverImage.publicId": publicId },
      { "gallery.publicId": publicId },
      { "videos.publicId": publicId },
      { "brochure.publicId": publicId },
    ],
  });
  if (!inUse) await deleteFile(publicId, type);
  res.json({ ok: true, deleted: !inUse });
});

export default router;
