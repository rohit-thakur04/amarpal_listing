import { Router } from "express";
import { Project } from "../models/Project.js";
import { validate } from "../middleware/validate.js";
import { deleteMany } from "../services/storage.js";
import { notFound } from "../utils/httpError.js";
import {
  featureInput,
  objectId,
  projectInput,
  publishInput,
  reorderInput,
  statusInput,
} from "../validation/schemas.js";

const router = Router();

async function findOr404(id) {
  objectId.parse(id);
  const project = await Project.findById(id);
  if (!project) throw notFound("Project");
  return project;
}

/** Only one project can be featured: switch the star off on all others. */
async function makeOnlyFeatured(project) {
  if (project.isFeatured) {
    await Project.updateMany({ _id: { $ne: project._id }, isFeatured: true }, { $set: { isFeatured: false } });
  }
}

router.get("/", async (_req, res) => {
  res.json(await Project.find().sort({ sortOrder: 1, createdAt: -1 }).lean());
});

router.post("/", validate(projectInput), async (req, res) => {
  const data = { ...req.body };
  if (data.sortOrder === undefined) {
    // New projects go to the top of the list.
    const first = await Project.findOne().sort({ sortOrder: 1 }).select("sortOrder").lean();
    data.sortOrder = first ? first.sortOrder - 1 : 0;
  }
  const project = await Project.create(data);
  await makeOnlyFeatured(project);
  res.status(201).json(project);
});

// Must be registered before "/:id" routes.
router.put("/reorder", validate(reorderInput), async (req, res) => {
  const ops = req.body.ids.map((id, index) => ({
    updateOne: { filter: { _id: id }, update: { $set: { sortOrder: index } } },
  }));
  await Project.bulkWrite(ops);
  res.json({ ok: true });
});

router.get("/:id", async (req, res) => {
  res.json(await findOr404(req.params.id));
});

router.put("/:id", validate(projectInput), async (req, res) => {
  const project = await findOr404(req.params.id);
  const before = project.allMedia();
  project.set(req.body);
  await project.save();
  await makeOnlyFeatured(project);
  // Delete files that were removed from the project.
  const stillUsed = new Set(project.allMedia().map((m) => m.publicId));
  await deleteMany(before.filter((m) => !stillUsed.has(m.publicId)));
  res.json(project);
});

router.delete("/:id", async (req, res) => {
  const project = await findOr404(req.params.id);
  const media = project.allMedia();
  await project.deleteOne();
  await deleteMany(media);
  res.json({ ok: true });
});

router.patch("/:id/status", validate(statusInput), async (req, res) => {
  const project = await findOr404(req.params.id);
  project.status = req.body.status;
  await project.save();
  res.json(project);
});

router.patch("/:id/publish", validate(publishInput), async (req, res) => {
  const project = await findOr404(req.params.id);
  project.isPublished = req.body.isPublished;
  await project.save();
  res.json(project);
});

router.patch("/:id/feature", validate(featureInput), async (req, res) => {
  const project = await findOr404(req.params.id);
  project.isFeatured = req.body.isFeatured;
  await project.save();
  await makeOnlyFeatured(project);
  res.json(project);
});

export default router;
