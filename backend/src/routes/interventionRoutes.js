import { Router } from "express";
import { authenticate, authorizeRoles } from "../middlewares/authMiddleware.js";
import { createIntervention } from "../controllers/interventionController.js";

const router = Router();
router.post("/", authenticate, authorizeRoles("client"), createIntervention);
export default router;
