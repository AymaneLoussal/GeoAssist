import { Router } from "express";
import { authenticate, authorizeRoles } from "../middlewares/authMiddleware.js";
import { getSites, createSite, updateSite } from "../controllers/siteController.js";

const router = Router();
router.get("/", authenticate, authorizeRoles("client"), getSites);
router.post("/", authenticate, authorizeRoles("client"), createSite);
router.patch("/:id", authenticate, authorizeRoles("client"), updateSite);
export default router;
