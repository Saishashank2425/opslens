import { createRateLimiter } from "./middleware/rateLimit.js";
import { publicWorkspace } from "./middleware/workspace.js";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { errorHandler } from "./middleware/errorHandler.js";
import { notFoundHandler } from "./middleware/notFound.js";
import {
  createPublicDemoGuard,
  isPublicDemoDeployment,
} from "./middleware/publicDemo.js";
import dashboardRouter from "./routes/dashboard.routes.js";
import demoRouter from "./routes/demo.routes.js";
import healthRouter from "./routes/health.routes.js";
import incidentRouter from "./routes/incident.routes.js";
import serviceRouter from "./routes/service.routes.js";

const app = express();

app.use(helmet());
app.use(cors({ origin: "http://127.0.0.1:5173" }));
app.use(express.json({ limit: "100kb" }));
app.use("/api/health", healthRouter);
app.use(
  ["/api/dashboard", "/api/services", "/api/incidents"],
  createPublicDemoGuard(isPublicDemoDeployment()),
);
app.use("/api/dashboard", dashboardRouter);
if (isPublicDemoDeployment()) {
  app.set("json replacer", (key, value) => {
    if (["workspace", "expiresAt", "seedReady"].includes(key)) return undefined;
    return key === "slug" && typeof value === "string" ? value.replace(/^[a-f0-9]{64}:/, "") : value;
  });
  const writes = createRateLimiter({ limit: 90, demo: true });
  app.use("/api/demo", (req, res, next) =>
    req.method === "GET" ? next() : writes(req, res, next), publicWorkspace);
  app.use("/api/demo/dashboard", dashboardRouter);
  app.use("/api/demo/services", serviceRouter);
  app.use("/api/demo/incidents", incidentRouter);
}
app.use("/api/demo", demoRouter);
app.use("/api/services", serviceRouter);
app.use("/api/incidents", incidentRouter);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
