import mongoose from "mongoose";
import geoPointSchema from "./geoPointSchema.js";

export const USER_ROLES = ["client", "technicien"];

const userSchema = new mongoose.Schema(
  {
    nom: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Invalid email address"],
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      required: true,
      enum: USER_ROLES,
    },
    disponible: {
      type: Boolean,
      default: false,
    },
    localisation: {
      type: geoPointSchema,
      default: undefined,
    },
    positionUpdatedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.password;
        return ret;
      },
    },
  },
);

const User = mongoose.model("User", userSchema);

export default User;
