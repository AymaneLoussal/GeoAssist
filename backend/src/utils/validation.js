import mongoose from "mongoose";

// JSON bodies use Object.prototype, Express query objects use a null prototype
export const isPlainObject = (value) => {
  if (value === null || typeof value !== "object") return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};

export const hasOnlyKeys = (object, allowedKeys) =>
  Object.keys(object).every((key) => allowedKeys.includes(key));

export const isTextBetween = (value, min, max) =>
  typeof value === "string" && value.trim().length >= min && value.trim().length <= max;

export const isObjectIdString = (value) =>
  typeof value === "string" && mongoose.isValidObjectId(value);
