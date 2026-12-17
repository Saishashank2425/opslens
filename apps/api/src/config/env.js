import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import { getIncidentAssistantConfig } from "./incidentAssistant.js";

const rootEnvPath = fileURLToPath(new URL("../../../../.env", import.meta.url));
dotenv.config({ path: rootEnvPath });

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function databaseName(uri, variableName) {
  let parsed;
  try {
    parsed = new URL(uri);
  } catch {
    throw new Error(`${variableName} must be a valid MongoDB connection URI`);
  }
  const name = parsed.pathname.replace(/^\/+/, "").split("/")[0];
  if (!name) {
    throw new Error(`${variableName} must include a database name`);
  }
  return name;
}

const mongoUri = required(
  process.env.NODE_ENV === "test" ? "MONGODB_TEST_URI" : "MONGODB_URI",
);
const expectedDatabase =
  process.env.NODE_ENV === "test" ? "opslens_test" : "opslens";
const actualDatabase = databaseName(
  mongoUri,
  process.env.NODE_ENV === "test" ? "MONGODB_TEST_URI" : "MONGODB_URI",
);

if (actualDatabase !== expectedDatabase) {
  throw new Error(
    `${process.env.NODE_ENV === "test" ? "MONGODB_TEST_URI" : "MONGODB_URI"} must target the ${expectedDatabase} database`,
  );
}

const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535");
}

const dnsServers = (process.env.DNS_SERVERS ?? "")
  .split(",")
  .map((server) => server.trim())
  .filter(Boolean);

const incidentAssistantConfig = getIncidentAssistantConfig();

export const config = {
  mongoUri,
  port,
  dnsServers,
  ...incidentAssistantConfig,
};
