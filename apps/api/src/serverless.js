import express from "express";
import app from "./app.js";
import { errorHandler } from "./middleware/errorHandler.js";

const serverlessApp = express();

serverlessApp.use(async (_request, _response, next) => {
  try {
    const [{ config }, { connectToDatabase }] = await Promise.all([
      import("./config/env.js"),
      import("./config/database.js"),
    ]);

    await connectToDatabase(config.mongoUri, config.dnsServers);
    next();

  } catch (error) {
    // Log database initialization errors without exposing credentials.
    console.error("Database initialization failed", {
  name: error.name,
  code: error.code,
  message: String(error.message ?? "")
    .replace(/mongodb(?:\+srv)?:\/\/[^\s]+/gi, "[REDACTED]"),
  missingMongoUri: !process.env.MONGODB_URI,
  nodeEnv: process.env.NODE_ENV,
});

    if (_request.path === "/api/health" || _request.path === "/api/health/") {
      return _response.status(503).json({
        status: "unavailable",
        database: "disconnected",
      });
    }

    next(error);
  }
});

serverlessApp.use(app);
serverlessApp.use(errorHandler);

export default serverlessApp;