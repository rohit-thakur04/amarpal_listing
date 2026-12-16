import { z } from "zod";
import { PAST_BADGES, STATUSES } from "../models/Project.js";
import { ENQUIRY_STATUSES } from "../models/Enquiry.js";
import { isOwnPublicId, optimisedUrl } from "../services/storage.js";

const text = (max, label) =>
  z.string({ error: `${label} must be text.` }).trim().max(max, `${label} is too long (max ${max} characters).`);
const optText = (max, label) => text(max, label).optional().default("");

const isHttpUrl = (v) => {
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
};
const httpUrl = (label) => z.string().trim().max(2000).refine(isHttpUrl, `${label} must be a full web address starting with https://`);
const optUrl = (label) => z.union([z.literal(""), httpUrl(label)]).optional().default("");

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id.");

export function youtubeId(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^(www\.|m\.)/, "");
    let id = null;
    if (host === "youtu.be") id = u.pathname.slice(1);
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (u.pathname === "/watch") id = u.searchParams.get("v");
      else {
        const m = u.pathname.match(/^\/(shorts|embed|live)\/([^/?#]+)/);
        if (m) id = m[2];
      }
    }
    return id && /^[\w-]{6,20}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

const publicId = z
  .string()
  .trim()
  .max(300)
  .optional()
  .default("")
  .refine((v) => v === "" || isOwnPublicId(v), "Unknown file.");

const media = z
  .object({
    url: httpUrl("File link"),
    publicId,
    resourceType: z.enum(["image", "video", "raw"]).optional().default("image"),
  })
  .transform((m) => ({ ...m, url: m.url.includes("res.cloudinary.com") ? optimisedUrl(m.url.replace("/upload/f_auto,q_auto/", "/upload/"), m.resourceType) : m.url }));

const video = z
  .object({
    url: httpUrl("Video link"),
    publicId,
    type: z.enum(["upload", "youtube"]).default("upload"),
    title: optText(80, "Video title"),
    caption: optText(120, "Video caption"),
  })
  .transform((v, ctx) => {
    if (v.type === "youtube") {
      const id = youtubeId(v.url);
      if (!id) {
        ctx.addIssue({ code: "custom", message: "That YouTube link does not look right. Copy it from the Share button on YouTube." });
        return z.NEVER;
      }
      return { ...v, url: `https://www.youtube.com/watch?v=${id}`, publicId: "" };
    }
    return v;
  });

const dateOrNull = z.preprocess(
  (v) => (v === "" || v === undefined ? null : v),
  z.coerce.date({ error: "Please pick a valid date." }).nullable()
);

const stringList = (maxItems, maxLen, label) =>
  z
    .array(z.string().trim().max(maxLen, `${label} item is too long.`))
    .max(maxItems, `Too many ${label.toLowerCase()} (max ${maxItems}).`)
    .optional()
    .default([])
    .transform((arr) => [...new Set(arr.filter(Boolean))]);

export const projectInput = z.object({
  title: text(120, "Project name").min(1, "Please enter the project name."),
  developer: optText(120, "Developer"),
  subtitle: optText(120, "Project type"),
  tagline: optText(160, "Tagline"),
  description: optText(3000, "Description"),
  status: z.enum(STATUSES, { error: "Please choose Current, Upcoming or Past." }),
  pastBadge: z.enum(PAST_BADGES).optional().default("delivered"),
  categories: stringList(12, 40, "Categories"),
  location: optText(200, "Location"),
  reraNumber: optText(200, "RERA number"),
  priceRange: optText(80, "Price"),
  launchDate: dateOrNull.optional().default(null),
  possessionDate: dateOrNull.optional().default(null),
  coverImage: media.nullable().optional().default(null),
  gallery: z.array(media).max(30, "Too many photos (max 30).").optional().default([]),
  videos: z.array(video).max(10, "Too many videos (max 10).").optional().default([]),
  brochure: media.nullable().optional().default(null),
  highlights: stringList(15, 200, "Highlights"),
  isFeatured: z.boolean().optional().default(false),
  isPublished: z.boolean().optional().default(false),
  sortOrder: z.number().int().optional(),
});

export const statusInput = z.object({ status: z.enum(STATUSES) });
export const publishInput = z.object({ isPublished: z.boolean() });
export const featureInput = z.object({ isFeatured: z.boolean() });
export const reorderInput = z.object({ ids: z.array(objectId).min(1).max(500) });

const phone = z
  .string()
  .trim()
  .max(20)
  .refine((v) => v === "" || /^[+\d][\d\s()-]{6,19}$/.test(v), "Please enter a valid phone number.")
  .optional()
  .default("");

export const settingsInput = z.object({
  phonePrimary: phone,
  phoneSecondary: phone,
  whatsappNumber: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v === "" || (v.length >= 10 && v.length <= 15), "WhatsApp number must include the country code, e.g. 919899786660.")
    .optional()
    .default(""),
  email: z.union([z.literal(""), z.email("Please enter a valid email address.")]).optional().default(""),
  officeAddress: optText(300, "Office address"),
  mapUrl: optUrl("Google Maps link"),
  officeHours: optText(120, "Office hours"),
  social: z
    .object({
      instagram: optUrl("Instagram link"),
      youtube: optUrl("YouTube link"),
      linkedin: optUrl("LinkedIn link"),
      facebook: optUrl("Facebook link"),
    })
    .optional()
    .default({}),
  yearsExperience: z.coerce.number().int().min(0).max(99).optional().default(15),
  stats: z
    .array(z.object({ value: text(12, "Number"), label: text(60, "Number label") }))
    .max(4, "Maximum 4 numbers.")
    .optional()
    .default([])
    .transform((arr) => arr.filter((s) => s.value || s.label)),
  websiteUrl: optUrl("Website address"),
});

export const enquiryInput = z.object({
  name: text(80, "Name").min(2, "Please enter your name."),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d][\d\s()-]{6,19}$/, "Please enter a valid phone number."),
  interest: optText(120, "Interest"),
  message: optText(2000, "Message"),
  projectId: z.union([z.literal(""), objectId]).optional().default(""),
  website: z.string().max(200).optional().default(""), // honeypot: real people leave it empty
});

export const enquiryUpdateInput = z.object({ status: z.enum(ENQUIRY_STATUSES) });

export const loginInput = z.object({
  email: z.string().trim().toLowerCase().max(200),
  password: z.string().max(200),
});

export const changePasswordInput = z
  .object({
    currentPassword: z.string().min(1, "Please enter your current password.").max(200),
    newPassword: z.string().min(8, "New password must be at least 8 characters.").max(200),
  })
  .refine((d) => d.currentPassword !== d.newPassword, {
    message: "New password must be different from the current one.",
    path: ["newPassword"],
  });

export const uploadKindInput = z.object({ kind: z.enum(["image", "video", "pdf"], { error: "Unknown file type." }) });
