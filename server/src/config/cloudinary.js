import { v2 as cloudinary } from "cloudinary";
import { env } from "./env.js";

const { cloudName, apiKey, apiSecret } = env.cloudinary;

export const cloudinaryEnabled = Boolean(cloudName && apiKey && apiSecret);

if (cloudinaryEnabled) {
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
} else if (env.isProd) {
  console.warn("⚠ Cloudinary is not configured, so uploads will not work in production.");
} else {
  console.log("ℹ Cloudinary not configured: uploads are saved to server/uploads (development only).");
}

export { cloudinary };
