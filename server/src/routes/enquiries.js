import { Router } from "express";
import { Enquiry, ENQUIRY_STATUSES } from "../models/Enquiry.js";
import { Project } from "../models/Project.js";
import { enquiryLimiter } from "../middleware/rateLimit.js";
import { validate } from "../middleware/validate.js";
import { notFound } from "../utils/httpError.js";
import { enquiryInput, enquiryUpdateInput, objectId } from "../validation/schemas.js";

export const publicEnquiries = Router();
publicEnquiries.post("/", enquiryLimiter, validate(enquiryInput), async (req, res) => {
  const { website, projectId, ...data } = req.body;
  // Honeypot: bots fill every field. Pretend it worked, save nothing.
  if (website) return res.status(201).json({ ok: true });

  let project = null;
  if (projectId) project = await Project.findOne({ _id: projectId, isPublished: true }).select("_id title").lean();
  else if (data.interest) project = await Project.findOne({ title: data.interest, isPublished: true }).select("_id").lean();

  await Enquiry.create({ ...data, project: project?._id || null });
  res.status(201).json({ ok: true });
});

export const adminEnquiries = Router();
adminEnquiries.get("/", async (req, res) => {
  const status = typeof req.query.status === "string" ? req.query.status : "";
  const filter = ENQUIRY_STATUSES.includes(status) ? { status } : {};
  const list = await Enquiry.find(filter)
    .sort({ createdAt: -1 })
    .limit(300)
    .populate("project", "title slug")
    .lean();
  res.json(list);
});
adminEnquiries.patch("/:id", validate(enquiryUpdateInput), async (req, res) => {
  objectId.parse(req.params.id);
  const enquiry = await Enquiry.findByIdAndUpdate(req.params.id, { $set: { status: req.body.status } }, { new: true })
    .populate("project", "title slug")
    .lean();
  if (!enquiry) throw notFound("Enquiry");
  res.json(enquiry);
});
