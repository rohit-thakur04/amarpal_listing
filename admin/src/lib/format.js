export const STATUS = {
  current: { label: "Current", long: "Selling now", badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
  upcoming: { label: "Upcoming", long: "Coming soon", badge: "bg-sky-500/15 text-sky-300 border-sky-500/30" },
  past: { label: "Past", long: "Completed", badge: "bg-zinc-500/20 text-zinc-300 border-zinc-500/30" },
};

export const ENQUIRY_STATUS = {
  new: { label: "New", badge: "bg-amber/15 text-amber-light border-amber/30" },
  contacted: { label: "Contacted", badge: "bg-sky-500/15 text-sky-300 border-sky-500/30" },
  closed: { label: "Closed", badge: "bg-zinc-500/20 text-zinc-300 border-zinc-500/30" },
};

export function formatDate(value, opts = { day: "numeric", month: "short", year: "numeric" }) {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-IN", opts);
}

export function formatDateTime(value) {
  if (!value) return "";
  return new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** "2026-03-01T00:00:00Z" → "2026-03-01" for <input type="date"> */
export const toDateInput = (v) => (v ? new Date(v).toISOString().slice(0, 10) : "");

export const telLink = (phone) => `tel:${String(phone).replace(/[^\d+]/g, "")}`;
export function whatsappLink(phone, text = "") {
  let digits = String(phone).replace(/\D/g, "");
  if (digits.length === 10) digits = "91" + digits; // Indian number without country code
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function youtubeId(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^(www\.|m\.)/, "");
    if (host === "youtu.be") return u.pathname.slice(1) || null;
    if (u.pathname === "/watch") return u.searchParams.get("v");
    const m = u.pathname.match(/^\/(shorts|embed|live)\/([^/?#]+)/);
    return m ? m[2] : null;
  } catch {
    return null;
  }
}

/** Show the smaller Cloudinary version for thumbnails. */
export function thumb(url, width = 400) {
  if (!url) return "";
  return url.includes("res.cloudinary.com") ? url.replace("/upload/f_auto,q_auto/", `/upload/f_auto,q_auto,w_${width}/`) : url;
}
