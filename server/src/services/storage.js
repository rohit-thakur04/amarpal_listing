/**
 * File storage. Uses Cloudinary when it is configured; otherwise (local
 * development only) saves files to server/uploads and serves them at /uploads.
 */
import { randomBytes } from "node:crypto";
import { copyFile, mkdir, unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cloudinary, cloudinaryEnabled } from "../config/cloudinary.js";
import { env } from "../config/env.js";
import { RESOURCE_TYPE } from "../utils/fileType.js";

export const UPLOADS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../uploads");
const LOCAL_PREFIX = "local/";

const folderFor = (kind) => `${env.cloudinary.folder}/${kind === "pdf" ? "brochures" : kind + "s"}`;
const randomName = () => `${Date.now().toString(36)}-${randomBytes(4).toString("hex")}`;

/** Insert automatic format + quality into a Cloudinary image/video URL. */
export function optimisedUrl(url, resourceType) {
  if (resourceType === "raw" || !url.includes("/upload/")) return url;
  return url.replace("/upload/", "/upload/f_auto,q_auto/");
}

/**
 * Store a file that is on disk.
 * @param {string} filePath  temp file path
 * @param {{kind:'image'|'video'|'pdf', ext:string}} opts
 * @returns {Promise<{url:string, publicId:string, resourceType:string}>}
 */
export async function storeFile(filePath, { kind, ext }) {
  const resourceType = RESOURCE_TYPE[kind];

  if (!cloudinaryEnabled) {
    if (env.isProd) throw new Error("Cloudinary is not configured on the server.");
    const name = `${randomName()}.${ext}`;
    const dir = path.join(UPLOADS_DIR, kind);
    await mkdir(dir, { recursive: true });
    await copyFile(filePath, path.join(dir, name));
    return { url: `${env.apiPublicUrl}/uploads/${kind}/${name}`, publicId: `${LOCAL_PREFIX}${kind}/${name}`, resourceType };
  }

  const options = { folder: folderFor(kind), resource_type: resourceType, overwrite: false };
  let result;
  if (kind === "image") {
    // Resize big photos on the way in (max 1600px) and compress.
    result = await cloudinary.uploader.upload(filePath, {
      ...options,
      transformation: [{ width: 1600, height: 1600, crop: "limit", quality: "auto:good" }],
    });
  } else if (kind === "video") {
    result = await new Promise((resolve, reject) =>
      cloudinary.uploader.upload_large(filePath, { ...options, chunk_size: 6_000_000 }, (err, res) =>
        err ? reject(err) : resolve(res)
      )
    );
  } else {
    // PDFs are stored as "raw" files so they can always be downloaded.
    result = await cloudinary.uploader.upload(filePath, { ...options, public_id: `${randomName()}.pdf` });
  }
  return { url: optimisedUrl(result.secure_url, resourceType), publicId: result.public_id, resourceType };
}

/** Delete a stored file. Never throws: a missing file is not an error. */
export async function deleteFile(publicId, resourceType = "image") {
  if (!publicId) return;
  try {
    if (publicId.startsWith(LOCAL_PREFIX)) {
      const rel = publicId.slice(LOCAL_PREFIX.length);
      const full = path.resolve(UPLOADS_DIR, rel);
      if (!full.startsWith(UPLOADS_DIR + path.sep)) return; // path traversal guard
      await unlink(full).catch(() => {});
      return;
    }
    if (!cloudinaryEnabled) return;
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType, invalidate: true });
  } catch (err) {
    console.warn(`Could not delete file ${publicId}:`, err.message);
  }
}

export async function deleteMany(items) {
  await Promise.all(items.map((m) => deleteFile(m.publicId, m.resourceType)));
}

/** Is this publicId one that our app created? */
export function isOwnPublicId(publicId) {
  return publicId.startsWith(LOCAL_PREFIX) || publicId.startsWith(`${env.cloudinary.folder}/`);
}

/** Signed parameters so the admin panel can upload big files straight to Cloudinary. */
export function directUploadSignature(kind) {
  if (!cloudinaryEnabled) return null;
  const timestamp = Math.round(Date.now() / 1000);
  const folder = folderFor(kind);
  const params = { folder, timestamp };
  const signature = cloudinary.utils.api_sign_request(params, env.cloudinary.apiSecret);
  const resourceType = RESOURCE_TYPE[kind];
  return {
    uploadUrl: `https://api.cloudinary.com/v1_1/${env.cloudinary.cloudName}/${resourceType}/upload`,
    apiKey: env.cloudinary.apiKey,
    timestamp,
    folder,
    signature,
    resourceType,
  };
}
