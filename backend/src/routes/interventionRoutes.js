import { Router } from "express";
import { authenticate, authorizeRoles } from "../middlewares/authMiddleware.js";
import { createIntervention, list, detail, nearby } from "../controllers/interventionController.js";

const router = Router();
router.get("/", authenticate, authorizeRoles("client", "technicien"), list);
router.get("/proches", authenticate, authorizeRoles("technicien"), nearby);
router.get("/:id", authenticate, authorizeRoles("client", "technicien"), detail);
router.post("/", authenticate, authorizeRoles("client"), createIntervention);
export default router;
