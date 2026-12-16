import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { createApp } from "./app.js";

try {
  await connectDB();
} catch (err) {
  console.error("✖ Could not connect to MongoDB. Check MONGODB_URI in server/.env\n ", err.message);
  process.exit(1);
}

const app = createApp();
app.listen(env.port, () => console.log(`✔ API running on http://localhost:${env.port}`));
