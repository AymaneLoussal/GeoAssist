import { Router } from "express";
import { authenticate, authorizeRoles } from "../middlewares/authMiddleware.js";
import { getSites } from "../controllers/siteController.js";

const router = Router();
router.get("/", authenticate, authorizeRoles("client"), getSites);
export default router;
