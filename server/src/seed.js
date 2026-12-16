/**
 * Fill the database with starting data.
 *   npm run seed            → adds settings + the Vantaje project if missing
 *   npm run seed -- --force → also overwrites the settings with the defaults below
 */
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { connectDB, disconnectDB } from "./config/db.js";
import { env } from "./config/env.js";
import { Project } from "./models/Project.js";
import { Settings } from "./models/Settings.js";
import { storeFile } from "./services/storage.js";
import { sniffFile } from "./utils/fileType.js";

const force = process.argv.includes("--force");
const ASSETS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../public-site/assets");

const SETTINGS = {
  phonePrimary: "+91 98997 86660",
  phoneSecondary: "+91 98991 22055",
  whatsappNumber: "919899786660",
  email: "amarpaalsingh1990@gmail.com",
  officeAddress: "Vatika Business Park, State Highway 13, Vatika City, Block W, Sector 49, Gurugram, Haryana 122018",
  mapUrl: "https://maps.google.com/?q=Vatika+Business+Park+Sector+49+Gurugram",
  officeHours: "All days · 9:00 am – 6:00 pm",
  social: {
    instagram: "https://www.instagram.com/amar.khatana1604",
    youtube: "https://youtube.com/@amarpalsingh1061",
    linkedin: "https://www.linkedin.com/in/amarpal-singh-71524a244",
    facebook: "https://www.facebook.com/share/1D839etrES/",
  },
  yearsExperience: 15,
  stats: [
    { value: "15+", label: "Years in real estate" },
    { value: "7", label: "Days a week available" },
    { value: "4", label: "Property types covered" },
    { value: "1:1", label: "Personal advice" },
  ],
  websiteUrl: env.publicSiteUrl,
};

async function upload(fileName) {
  const filePath = path.join(ASSETS, fileName);
  if (!existsSync(filePath)) throw new Error(`Missing file: ${filePath}`);
  const detected = await sniffFile(filePath);
  process.stdout.write(`  uploading ${fileName}… `);
  const stored = await storeFile(filePath, detected);
  console.log("done");
  return stored;
}

await connectDB();

// ---------- Settings ----------
const existing = await Settings.findOne({ key: "site" });
if (!existing) {
  await Settings.create({ key: "site", ...SETTINGS });
  console.log("✔ Settings created");
} else if (force) {
  existing.set(SETTINGS);
  await existing.save();
  console.log("✔ Settings overwritten (--force)");
} else {
  console.log("• Settings already exist (use --force to overwrite)");
}

// ---------- Vantaje ----------
if (await Project.exists({ slug: "vantaje" })) {
  console.log("• Vantaje project already exists");
} else {
  console.log("Adding the Vantaje project:");
  const cover = await upload("vantaje.jpg");
  const v1 = await upload("video-1.mp4");
  const v2 = await upload("video-2.mp4");
  await Project.updateMany({ isFeatured: true }, { $set: { isFeatured: false } });
  await Project.create({
    title: "Vantaje",
    developer: "Aura",
    subtitle: "Luxury Lifestyle Walk",
    tagline: "Business. Leisure. Everything in motion.",
    description:
      "A mixed-use destination on Sohna Road that brings retail, fine dining, entertainment and offices together in one landmark address. It suits investors looking for rental income and brands looking for strong footfall.",
    status: "current",
    categories: ["Retail", "Fine Dine", "Entertainment", "Offices"],
    location: "Sohna Road, Sector 48, Gurugram",
    reraNumber: "RC/REP/HARERA/GGM/390 of 2017/7(3)/95/2025/37 dated 23.12.2025",
    coverImage: cover,
    gallery: [cover],
    videos: [
      { url: v1.url, publicId: v1.publicId, type: "upload", title: "Vantaje Views", caption: "Location & project overview" },
      { url: v2.url, publicId: v2.publicId, type: "upload", title: "Shop. Dine. Unwind.", caption: "The Vantaje lifestyle" },
    ],
    highlights: [
      "Prime location on Sohna Road, Sector 48",
      "Retail, fine dining, entertainment & offices",
      "HARERA-registered project",
    ],
    isFeatured: true,
    isPublished: true,
    sortOrder: 0,
  });
  console.log("✔ Vantaje added (current, featured, published)");
}

console.log("\nDone. Next: npm run create-admin -- --email <email> --password <password>");
await disconnectDB();
