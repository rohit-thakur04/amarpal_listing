/**
 * Create the admin login (or reset its password).
 *   npm run create-admin -- --email you@example.com --password "a-strong-password"
 */
import { parseArgs } from "node:util";
import { connectDB, disconnectDB } from "./config/db.js";
import { Admin } from "./models/Admin.js";

const { values } = parseArgs({
  options: { email: { type: "string" }, password: { type: "string" } },
  strict: false,
});

const email = String(values.email || "").trim().toLowerCase();
const password = String(values.password || "");

if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 8) {
  console.error('\nUsage: npm run create-admin -- --email you@example.com --password "at-least-8-characters"\n');
  process.exit(1);
}

await connectDB();
let admin = await Admin.findOne();
const existed = Boolean(admin);
if (!admin) admin = new Admin({ email });
admin.email = email;
await admin.setPassword(password);
admin.tokenVersion += existed ? 1 : 0;
await admin.save();
console.log(existed ? `✔ Admin login updated: ${email}` : `✔ Admin login created: ${email}`);
console.log("  (There is only one admin account. Running this again replaces its email and password.)");
await disconnectDB();
