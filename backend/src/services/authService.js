import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { findUserByEmailWithPassword } from "../repositories/userRepository.js";

export const loginUser = async (email, password) => {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error("JWT_SECRET is not configured");
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await findUserByEmailWithPassword(normalizedEmail);

  if (!user) {
    const error = new Error("Invalid credentials");
    error.statusCode = 401;
    throw error;
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    const error = new Error("Invalid credentials");
    error.statusCode = 401;
    throw error;
  }

  const token = jwt.sign(
    { userId: user._id.toString(), role: user.role },
    jwtSecret,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );

  return {
    token,
    user: user.toJSON(),
  };
};
