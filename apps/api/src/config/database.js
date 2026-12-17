import dns from "node:dns";
import mongoose from "mongoose";

let connectionPromise;

export function connectToDatabase(uri, dnsServers = []) {
  const state = mongoose.connection.readyState;
  if (connectionPromise && (state === 1 || state === 2)) {
    return connectionPromise;
  }
  connectionPromise = undefined;

  if (dnsServers.length > 0) {
    dns.setServers(dnsServers);
  }

  const connection =
    state === 1
      ? Promise.resolve(mongoose.connection)
      : mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });

  connectionPromise = connection
    .then(async () => {
      await Promise.all(
        Object.values(mongoose.models).map((model) => model.init()),
      );
      return mongoose.connection;
    })
    .catch((error) => {
      connectionPromise = undefined;
      throw error;
    });

  return connectionPromise;
}

export function getDatabaseStatus() {
  return mongoose.connection.readyState === 1 ? "connected" : "disconnected";
}
