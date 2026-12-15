import dns from "node:dns";
import mongoose from "mongoose";

export async function connectToDatabase(uri, dnsServers = []) {
  if (dnsServers.length > 0) {
    dns.setServers(dnsServers);
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}

export function getDatabaseStatus() {
  return mongoose.connection.readyState === 1 ? "connected" : "disconnected";
}
