import app from "./app.js";
import { connectToDatabase } from "./config/database.js";
import { config } from "./config/env.js";

try {
  await connectToDatabase(config.mongoUri, config.dnsServers);
  app.listen(config.port, "127.0.0.1", () => {
    console.log(`OpsLens API listening on http://localhost:${config.port}`);
  });
} catch (error) {
  console.error("Could not start OpsLens API:", error.name, error.code ?? "");
  process.exitCode = 1;
}
