import { open } from "node:fs/promises";

/** Upload rules for each kind of file. */
export const UPLOAD_RULES = {
  image: {
    maxBytes: 10 * 1024 * 1024,
    mimes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
    label: "photo (JPG, PNG, WEBP)",
  },
  video: {
    maxBytes: 100 * 1024 * 1024,
    mimes: ["video/mp4", "video/quicktime", "video/webm"],
    label: "video (MP4, MOV, WEBM)",
  },
  pdf: {
    maxBytes: 10 * 1024 * 1024,
    mimes: ["application/pdf"],
    label: "PDF",
  },
};

export const RESOURCE_TYPE = { image: "image", video: "video", pdf: "raw" };

/**
 * Read the first bytes of a file and work out what it really is,
 * so a renamed file (e.g. virus.exe → photo.jpg) is rejected.
 */
export async function sniffFile(path) {
  const fh = await open(path, "r");
  try {
    const buf = Buffer.alloc(16);
    await fh.read(buf, 0, 16, 0);
    const hex = buf.toString("hex");
    const ascii = buf.toString("latin1");
    if (hex.startsWith("ffd8ff")) return { kind: "image", ext: "jpg" };
    if (hex.startsWith("89504e470d0a1a0a")) return { kind: "image", ext: "png" };
    if (ascii.startsWith("GIF8")) return { kind: "image", ext: "gif" };
    if (ascii.startsWith("RIFF") && ascii.slice(8, 12) === "WEBP") return { kind: "image", ext: "webp" };
    if (ascii.startsWith("%PDF")) return { kind: "pdf", ext: "pdf" };
    if (ascii.slice(4, 8) === "ftyp") {
      const brand = ascii.slice(8, 12);
      return { kind: "video", ext: brand.startsWith("qt") ? "mov" : "mp4" };
    }
    if (hex.startsWith("1a45dfa3")) return { kind: "video", ext: "webm" };
    return null;
  } finally {
    await fh.close();
  }
}
