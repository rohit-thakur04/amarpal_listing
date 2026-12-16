import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { requireAuth } from "./middleware/auth.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { apiLimiter } from "./middleware/rateLimit.js";
import { sanitize } from "./middleware/sanitize.js";
import adminProjects from "./routes/adminProjects.js";
import auth from "./routes/auth.js";
import { adminEnquiries, publicEnquiries } from "./routes/enquiries.js";
import publicProjects from "./routes/publicProjects.js";
import { adminSettings, publicSettings } from "./routes/settings.js";
import stats from "./routes/stats.js";
import upload from "./routes/upload.js";
import { UPLOADS_DIR } from "./services/storage.js";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1); // Render / Railway sit behind one proxy
  app.disable("x-powered-by");

  app.use(
    helmet({
      // Images/videos served from /uploads (dev) must load on the other sites.
      crossOriginResourcePolicy: { policy: "cross-origin" },
    })
  );
  app.use(
    cors({
      origin(origin, cb) {
        // No Origin header = same-origin request, curl, or server-to-server.
        if (!origin || env.corsOrigins.includes(origin)) return cb(null, true);
        cb(new Error("Not allowed by CORS"));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());
  app.use(sanitize);

  app.get("/api/health", (_req, res) => res.json({ ok: true }));

  // Local development file storage (when Cloudinary is not configured).
  if (!env.isProd) app.use("/uploads", express.static(UPLOADS_DIR, { maxAge: "1d" }));

  app.use("/api", apiLimiter);

  // Public
  app.use("/api/projects", publicProjects);
  app.use("/api/settings", publicSettings);
  app.use("/api/enquiries", publicEnquiries);
  app.use("/api/auth", auth);

  // Admin (login required)
  app.use("/api/admin", requireAuth, (_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  app.use("/api/admin/projects", adminProjects);
  app.use("/api/admin/settings", adminSettings);
  app.use("/api/admin/enquiries", adminEnquiries);
  app.use("/api/admin/upload", upload);
  app.use("/api/admin/stats", stats);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
