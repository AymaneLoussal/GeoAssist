import { Router } from "express";
import { authenticate, authorizeRoles } from "../middlewares/authMiddleware.js";
import { getSectorStatistics } from "../controllers/statistiquesController.js";

const router = Router();
router.get("/secteurs", authenticate, authorizeRoles("client"), getSectorStatistics);
export default router;
