import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import complianceRouter from "./compliance";
import auditRouter from "./audit";
import statsRouter from "./stats";
import aiRouter from "./ai";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(complianceRouter);
router.use(auditRouter);
router.use(statsRouter);
router.use(aiRouter);

export default router;
