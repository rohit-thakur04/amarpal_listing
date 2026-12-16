import axios from "axios";
import { api } from "./api";
import { resizeImage } from "./image";

export const MB = 1024 * 1024;
export const LIMITS = { image: 10 * MB, video: 100 * MB, pdf: 10 * MB };
export const ACCEPT = {
  image: "image/jpeg,image/png,image/webp,image/gif",
  video: "video/mp4,video/quicktime,video/webm",
  pdf: "application/pdf",
};
// Files bigger than this go straight to Cloudinary (hosting proxies limit request size).
const DIRECT_OVER = 4 * MB;

/**
 * Upload a file. Returns { url, publicId, resourceType }.
 * @param {File} file
 * @param {'image'|'video'|'pdf'} kind
 * @param {(percent:number)=>void} onProgress
 */
export async function uploadFile(file, kind, onProgress = () => {}, signal) {
  if (kind === "image") file = await resizeImage(file);
  if (file.size > LIMITS[kind]) {
    throw new Error(`This file is too large (${(file.size / MB).toFixed(1)} MB). Maximum is ${LIMITS[kind] / MB} MB.`);
  }
  const progress = (e) => e.total && onProgress(Math.round((e.loaded / e.total) * 100));

  if (kind === "video" || file.size > DIRECT_OVER) {
    const { data: sig } = await api.post("/admin/upload/signature", { kind });
    if (sig.direct) {
      const form = new FormData();
      form.append("file", file);
      form.append("api_key", sig.apiKey);
      form.append("timestamp", sig.timestamp);
      form.append("signature", sig.signature);
      form.append("folder", sig.folder);
      const { data } = await axios.post(sig.uploadUrl, form, { onUploadProgress: progress, signal, timeout: 0 });
      return { url: data.secure_url, publicId: data.public_id, resourceType: data.resource_type };
    }
  }

  const form = new FormData();
  form.append("kind", kind);
  form.append("file", file);
  const { data } = await api.post("/admin/upload", form, { onUploadProgress: progress, signal, timeout: 0 });
  return data;
}

/** Remove a file that was uploaded but never saved in a project. */
export function discardUpload(media) {
  if (!media?.publicId) return;
  api
    .delete(`/admin/upload/${encodeURIComponent(media.publicId)}`, { params: { type: media.resourceType || "image" } })
    .catch(() => {});
}
