import cors from "cors";
import express from "express";
import helmet from "helmet";
import { errorHandler } from "./middleware/errorHandler.js";
import { notFoundHandler } from "./middleware/notFound.js";
import dashboardRouter from "./routes/dashboard.routes.js";
import healthRouter from "./routes/health.routes.js";
import incidentRouter from "./routes/incident.routes.js";
import serviceRouter from "./routes/service.routes.js";

const app = express();

app.use(helmet());
app.use(cors({ origin: "http://127.0.0.1:5173" }));
app.use(express.json({ limit: "100kb" }));
app.use("/api/health", healthRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/services", serviceRouter);
app.use("/api/incidents", incidentRouter);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
