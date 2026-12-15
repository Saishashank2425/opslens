import mongoose from "mongoose";
import { config } from "../src/config/env.js";
import { connectToDatabase } from "../src/config/database.js";
import { seedDemo } from "../src/services/demoSeed.js";

try {
  await connectToDatabase(config.mongoUri, config.dnsServers);
  await seedDemo();
  console.log("Demo services and incident are ready.");
} catch (error) {
  console.error("Demo seed failed:", error.name, error.code ?? "");
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
