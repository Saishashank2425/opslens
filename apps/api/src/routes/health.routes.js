import { isPublicDemoDeployment } from "../middleware/publicDemo.js";
import { Router } from "express";
import { getDatabaseStatus } from "../config/database.js";

const router = Router();

router.get("/", (_request, response) => {
  const database = getDatabaseStatus();
  response.status(database === "connected" ? 200 : 503).json({
    status: database === "connected" ? "ok" : "unavailable",
    database,
    ...(isPublicDemoDeployment() ? { publicDemo: true } : {}),
  });
});

export default router;
