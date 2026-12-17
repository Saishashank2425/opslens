import express from "express";
import { resolve } from "node:path";
import api from "../apps/api/src/serverless.js";

if (process.env.NODE_ENV !== "test" || process.env.PUBLIC_DEMO_MODE !== "true" ||
    process.env.MONGODB_TEST_URI !== "mongodb://127.0.0.1:27017/opslens_test") {
  throw new Error("Run this fixture through npm run test:e2e with local MongoDB.");
}

// Mirror Vercel's API-first routing against the built frontend.
const app = express();
app.use((req, res, next) => req.path.startsWith("/api/") ? api(req, res, next) : next());
app.use(express.static("apps/web/dist"));
app.get("/app", (_req, res) => res.sendFile(resolve("apps/web/dist/index.html")));
app.listen(4188, "127.0.0.1");
