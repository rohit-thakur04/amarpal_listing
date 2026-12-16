import { Router } from "express";
import { Enquiry } from "../models/Enquiry.js";
import { Project } from "../models/Project.js";

const router = Router();

router.get("/", async (_req, res) => {
  const [current, upcoming, past, drafts, newEnquiries, totalEnquiries, recentEnquiries] = await Promise.all([
    Project.countDocuments({ isPublished: true, status: "current" }),
    Project.countDocuments({ isPublished: true, status: "upcoming" }),
    Project.countDocuments({ isPublished: true, status: "past" }),
    Project.countDocuments({ isPublished: false }),
    Enquiry.countDocuments({ status: "new" }),
    Enquiry.countDocuments(),
    Enquiry.find().sort({ createdAt: -1 }).limit(5).populate("project", "title").lean(),
  ]);
  res.json({ current, upcoming, past, drafts, newEnquiries, totalEnquiries, recentEnquiries });
});

export default router;
