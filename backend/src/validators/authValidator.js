import { httpError } from "../utils/httpError.js";

export const validateLogin = (req, res, next) => {
  const { email, password } = req.body || {};

  if (typeof email !== "string" || typeof password !== "string") {
    return next(httpError(400, "Email and password are required"));
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (!normalizedEmail || password.length === 0) {
    return next(httpError(400, "Email and password are required"));
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(normalizedEmail)) {
    return next(httpError(400, "Invalid email format"));
  }

  req.body.email = normalizedEmail;
  next();
};
