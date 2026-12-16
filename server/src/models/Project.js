import mongoose from "mongoose";
import { slugify } from "../utils/slugify.js";

export const STATUSES = ["current", "past", "upcoming"];
export const PAST_BADGES = ["delivered", "sold-out"];

const mediaSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, default: "" },
    resourceType: { type: String, enum: ["image", "video", "raw"], default: "image" },
  },
  { _id: false }
);

const videoSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, default: "" },
    type: { type: String, enum: ["upload", "youtube"], default: "upload" },
    title: { type: String, trim: true, maxlength: 80, default: "" },
    caption: { type: String, trim: true, maxlength: 120, default: "" },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, unique: true, index: true },
    developer: { type: String, trim: true, maxlength: 120, default: "" },
    subtitle: { type: String, trim: true, maxlength: 120, default: "" }, // e.g. "Luxury Lifestyle Walk"
    tagline: { type: String, trim: true, maxlength: 160, default: "" },
    description: { type: String, trim: true, maxlength: 3000, default: "" },
    status: { type: String, enum: STATUSES, required: true, default: "current", index: true },
    pastBadge: { type: String, enum: PAST_BADGES, default: "delivered" },
    categories: { type: [String], default: [] },
    location: { type: String, trim: true, maxlength: 200, default: "" },
    reraNumber: { type: String, trim: true, maxlength: 200, default: "" },
    priceRange: { type: String, trim: true, maxlength: 80, default: "" },
    launchDate: { type: Date, default: null },
    possessionDate: { type: Date, default: null },
    coverImage: { type: mediaSchema, default: null },
    gallery: { type: [mediaSchema], default: [] },
    videos: { type: [videoSchema], default: [] },
    brochure: { type: mediaSchema, default: null },
    highlights: { type: [String], default: [] },
    isFeatured: { type: Boolean, default: false, index: true },
    isPublished: { type: Boolean, default: false, index: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

projectSchema.index({ isPublished: 1, status: 1, sortOrder: 1 });

/** Every Cloudinary/local file this project uses (for cleanup). */
projectSchema.methods.allMedia = function allMedia() {
  const list = [];
  if (this.coverImage?.publicId) list.push(this.coverImage);
  for (const g of this.gallery || []) if (g.publicId) list.push(g);
  for (const v of this.videos || [])
    if (v.type === "upload" && v.publicId) list.push({ publicId: v.publicId, resourceType: "video" });
  if (this.brochure?.publicId) list.push(this.brochure);
  return list.map((m) => ({ publicId: m.publicId, resourceType: m.resourceType || "image" }));
};

// Create a unique, readable web address part ("vantaje", "vantaje-2"…)
projectSchema.pre("validate", async function () {
  if (!this.isNew && !this.isModified("title") && this.slug) return;
  const base = slugify(this.title);
  let candidate = base;
  for (let i = 2; await this.constructor.exists({ slug: candidate, _id: { $ne: this._id } }); i++) {
    candidate = `${base}-${i}`;
  }
  this.slug = candidate;
});

export const Project = mongoose.model("Project", projectSchema);
