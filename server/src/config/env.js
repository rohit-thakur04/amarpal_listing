import "dotenv/config";

const required = (name) => {
  const value = process.env[name];
  if (!value) {
    console.error(`\n✖ Missing setting "${name}" in server/.env (see .env.example)\n`);
    process.exit(1);
  }
  return value;
};

const isProd = process.env.NODE_ENV === "production";
const port = Number(process.env.PORT) || 4000;

const jwtSecret = required("JWT_SECRET");
if (isProd && jwtSecret.length < 32) {
  console.error("\n✖ JWT_SECRET must be at least 32 characters in production.\n");
  process.exit(1);
}

export const env = {
  isProd,
  port,
  mongoUri: required("MONGODB_URI"),
  jwtSecret,
  corsOrigins: (process.env.CORS_ORIGINS || "")
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean),
  publicSiteUrl: (process.env.PUBLIC_SITE_URL || "").replace(/\/+$/, ""),
  apiPublicUrl: (process.env.API_PUBLIC_URL || `http://localhost:${port}`).replace(/\/+$/, ""),
  cookieSameSite: (process.env.COOKIE_SAMESITE || "lax").toLowerCase(),
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
    apiKey: process.env.CLOUDINARY_API_KEY || "",
    apiSecret: process.env.CLOUDINARY_API_SECRET || "",
    folder: process.env.CLOUDINARY_FOLDER || "amarpal",
  },
};
