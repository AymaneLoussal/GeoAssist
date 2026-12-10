import { Router } from "express";
import { authenticate, authorizeRoles } from "../middlewares/authMiddleware.js";
import { updatePosition, updateAvailability } from "../controllers/technicienController.js";

const router = Router();
router.patch("/me/position", authenticate, authorizeRoles("technicien"), updatePosition);
router.patch("/me/disponibilite", authenticate, authorizeRoles("technicien"), updateAvailability);
export default router;
