import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { findUserById } from "../repositories/userRepository.js";

export const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    const error = new Error("Authentication required");
    error.statusCode = 401;
    return next(error);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    const error = new Error("Authentication required");
    error.statusCode = 401;
    return next(error);
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    return next(new Error("JWT_SECRET is not configured"));
  }

  let decoded;
  try {
    decoded = jwt.verify(token, jwtSecret);
  } catch {
    const error = new Error("Invalid or expired token");
    error.statusCode = 401;
    return next(error);
  }

  if (!decoded?.userId || !mongoose.isValidObjectId(decoded.userId)) {
    const error = new Error("Invalid or expired token");
    error.statusCode = 401;
    return next(error);
  }

  const user = await findUserById(decoded.userId);
  if (!user) {
    const error = new Error("Invalid or expired token");
    error.statusCode = 401;
    return next(error);
  }

  req.user = user;
  next();
};

export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      const error = new Error("Authentication required");
      error.statusCode = 401;
      return next(error);
    }

    if (!allowedRoles.includes(req.user.role)) {
      const error = new Error("Insufficient permissions");
      error.statusCode = 403;
      return next(error);
    }

    next();
  };
};
