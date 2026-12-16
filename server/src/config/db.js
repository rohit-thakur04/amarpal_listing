import mongoose from "mongoose";
import { env } from "./env.js";

// NoSQL-injection protection: every request body is validated with Zod
// (unknown keys dropped, values type-checked) and "$" keys are stripped by
// middleware/sanitize.js, so user input never reaches a query as an operator.
mongoose.set("strictQuery", true);

export async function connectDB(uri = env.mongoUri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  console.log("✔ Connected to MongoDB");
  return mongoose.connection;
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
