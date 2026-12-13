import mongoose from "mongoose";

export const isValidCoordinates = (coordinates) => {
  if (!Array.isArray(coordinates) || coordinates.length !== 2) {
    return false;
  }

  const [longitude, latitude] = coordinates;

  if (typeof longitude !== "number" || typeof latitude !== "number") {
    return false;
  }

  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) {
    return false;
  }

  return longitude >= -180 && longitude <= 180 && latitude >= -90 && latitude <= 90;
};

// Checks type and coordinates only: extra keys are not rejected here
export const isGeoJsonPoint = (value) =>
  value?.type === "Point" && isValidCoordinates(value.coordinates);

const geoPointSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["Point"],
      required: true,
    },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: isValidCoordinates,
        message: "Coordinates must be [longitude, latitude] within valid bounds",
      },
    },
  },
  { _id: false },
);

export default geoPointSchema;
