import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

dotenv.config({ path: fileURLToPath(new URL("../../../.env", import.meta.url)) });

if (process.env.RUN_DB_INTEGRATION === "true") {
  const uri = process.env.MONGODB_TEST_URI;
  if (!uri) {
    throw new Error("RUN_DB_INTEGRATION=true requires MONGODB_TEST_URI");
  }
  let database;
  try {
    database = new URL(uri).pathname.replace(/^\/+/, "").split("/")[0];
  } catch {
    throw new Error("MONGODB_TEST_URI must be a valid connection URI");
  }
  if (database !== "opslens_test") {
    throw new Error("MONGODB_TEST_URI must target the opslens_test database");
  }
}
