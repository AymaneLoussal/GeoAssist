import { Router } from "express";
import { authenticate, authorizeRoles } from "../middlewares/authMiddleware.js";
import {
  createIntervention,
  list,
  detail,
  nearby,
  take,
  status,
  note,
} from "../controllers/interventionController.js";

const router = Router();
router.get("/", authenticate, authorizeRoles("client", "technicien"), list);
router.get("/proches", authenticate, authorizeRoles("technicien"), nearby);
router.get("/:id", authenticate, authorizeRoles("client", "technicien"), detail);
router.patch("/:id/prise-en-charge", authenticate, authorizeRoles("technicien"), take);
router.patch("/:id/statut", authenticate, authorizeRoles("technicien"), status);
router.post("/:id/notes", authenticate, authorizeRoles("client", "technicien"), note);
router.post("/", authenticate, authorizeRoles("client"), createIntervention);
export default router;
