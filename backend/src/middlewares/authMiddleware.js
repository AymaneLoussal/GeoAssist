import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { findUserById } from "../repositories/userRepository.js";
import { httpError } from "../utils/httpError.js";

export const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(httpError(401, "Authentication required"));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(httpError(401, "Authentication required"));
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    return next(new Error("JWT_SECRET is not configured"));
  }

  let decoded;
  try {
    decoded = jwt.verify(token, jwtSecret);
  } catch {
    return next(httpError(401, "Invalid or expired token"));
  }

  if (!decoded?.userId || !mongoose.isValidObjectId(decoded.userId)) {
    return next(httpError(401, "Invalid or expired token"));
  }

  const user = await findUserById(decoded.userId);
  if (!user) {
    return next(httpError(401, "Invalid or expired token"));
  }

  req.user = user;
  next();
};

export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(httpError(401, "Authentication required"));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(httpError(403, "Insufficient permissions"));
    }

    next();
  };
};
