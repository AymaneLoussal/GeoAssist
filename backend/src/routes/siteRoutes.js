import { Router } from "express";
import { authenticate, authorizeRoles } from "../middlewares/authMiddleware.js";
import { getSites, createSite } from "../controllers/siteController.js";

const router = Router();
router.get("/", authenticate, authorizeRoles("client"), getSites);
router.post("/", authenticate, authorizeRoles("client"), createSite);
export default router;
