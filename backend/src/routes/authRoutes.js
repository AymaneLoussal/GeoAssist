import { Router } from "express";
import { login, getMe } from "../controllers/authController.js";
import { authenticate } from "../middlewares/authMiddleware.js";
import { validateLogin } from "../validators/authValidator.js";

const router = Router();

router.post("/login", validateLogin, login);
router.get("/me", authenticate, getMe);

export default router;
