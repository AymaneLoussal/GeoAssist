import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { findUserByEmailWithPassword } from "../repositories/userRepository.js";
import { httpError } from "../utils/httpError.js";

export const loginUser = async (email, password) => {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error("JWT_SECRET is not configured");
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await findUserByEmailWithPassword(normalizedEmail);

  if (!user) {
    throw httpError(401, "Invalid credentials");
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    throw httpError(401, "Invalid credentials");
  }

  const token = jwt.sign({ userId: user._id.toString(), role: user.role }, jwtSecret, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

  return {
    token,
    user: user.toJSON(),
  };
};
