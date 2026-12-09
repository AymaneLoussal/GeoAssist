import { Router } from "express";
import { authenticate, authorizeRoles } from "../middlewares/authMiddleware.js";
import { getSecteurs } from "../controllers/secteurController.js";

const router = Router();
router.get("/", authenticate, authorizeRoles("client"), getSecteurs);
export default router;
