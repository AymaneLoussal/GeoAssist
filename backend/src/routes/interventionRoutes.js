import { Router } from "express";
import { authenticate, authorizeRoles } from "../middlewares/authMiddleware.js";
import {
  createIntervention,
  getInterventions,
  getInterventionDetail,
  getNearbyInterventions,
  acceptIntervention,
  updateInterventionStatus,
  createInterventionNote,
} from "../controllers/interventionController.js";

const router = Router();
router.get("/", authenticate, authorizeRoles("client", "technicien"), getInterventions);
router.get("/proches", authenticate, authorizeRoles("technicien"), getNearbyInterventions);
router.get("/:id", authenticate, authorizeRoles("client", "technicien"), getInterventionDetail);
router.patch(
  "/:id/prise-en-charge",
  authenticate,
  authorizeRoles("technicien"),
  acceptIntervention,
);
router.patch("/:id/statut", authenticate, authorizeRoles("technicien"), updateInterventionStatus);
router.post(
  "/:id/notes",
  authenticate,
  authorizeRoles("client", "technicien"),
  createInterventionNote,
);
router.post("/", authenticate, authorizeRoles("client"), createIntervention);
export default router;
