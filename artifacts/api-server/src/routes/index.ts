import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import conversationsRouter from "./conversations";
import messagesRouter from "./messages";
import tasksRouter from "./tasks";
import uploadRouter from "./upload";
import billingRouter from "./billing";
import imagineRouter from "./imagine";
import adminRouter from "./admin";
import siteSettingsRouter from "./site-settings";
import pagesRouter from "./pages";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(conversationsRouter);
router.use(messagesRouter);
router.use(tasksRouter);
router.use(uploadRouter);
router.use(billingRouter);
router.use(imagineRouter);
router.use(adminRouter);
router.use(siteSettingsRouter);
router.use(pagesRouter);

export default router;
