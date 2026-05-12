import { Router, type IRouter } from "express";
import { AiHealthResponse } from "@workspace/api-zod";

const router: IRouter = Router();

const startTime = Date.now();

router.get("/ai/health", async (_req, res): Promise<void> => {
  const uptimeSecs = (Date.now() - startTime) / 1000;
  res.json(AiHealthResponse.parse({
    status: "ok",
    model: "llama-3.3-70b (simulated)",
    uptime: uptimeSecs,
    avgResponseTime: 420,
  }));
});

export default router;
