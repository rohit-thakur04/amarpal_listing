import { Router } from "express";
import { Project, STATUSES } from "../models/Project.js";
import { notFound } from "../utils/httpError.js";

const router = Router();
const PUBLIC_FIELDS = "-__v -sortOrder -isPublished";
const SORT = { sortOrder: 1, createdAt: -1 };

router.use((_req, res, next) => {
  res.set("Cache-Control", "no-cache");
  next();
});

// GET /api/projects?status=current|past|upcoming
router.get("/", async (req, res) => {
  const filter = { isPublished: true };
  const status = typeof req.query.status === "string" ? req.query.status : "";
  if (status) {
    if (!STATUSES.includes(status)) return res.status(400).json({ message: "Unknown status." });
    filter.status = status;
  }
  res.json(await Project.find(filter).select(PUBLIC_FIELDS).sort(SORT).lean());
});

router.get("/featured", async (_req, res) => {
  const project = await Project.findOne({ isPublished: true, isFeatured: true }).select(PUBLIC_FIELDS).lean();
  res.json(project || null);
});

router.get("/:slug", async (req, res) => {
  const slug = String(req.params.slug).toLowerCase();
  if (!/^[a-z0-9-]{1,90}$/.test(slug)) throw notFound("Project");
  const project = await Project.findOne({ slug, isPublished: true }).select(PUBLIC_FIELDS).lean();
  if (!project) throw notFound("Project");
  res.json(project);
});

export default router;
