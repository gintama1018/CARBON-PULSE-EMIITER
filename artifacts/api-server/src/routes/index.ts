import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import activitiesRouter from "./activities";
import insightsRouter from "./insights";
import goalsRouter from "./goals";
import statsRouter from "./stats";
import communityRouter from "./community";
import emissionFactorsRouter from "./emission-factors";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(activitiesRouter);
router.use(insightsRouter);
router.use(goalsRouter);
router.use(statsRouter);
router.use(communityRouter);
router.use(emissionFactorsRouter);

export default router;
