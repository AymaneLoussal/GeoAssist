import mongoose from "mongoose";
import geoPointSchema from "./geoPointSchema.js";

const siteSchema = new mongoose.Schema(
  {
    nom: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    adresse: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 255,
    },
    localisation: {
      type: geoPointSchema,
      required: true,
    },
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    secteur: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Secteur",
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

siteSchema.index({ client: 1 });
siteSchema.index({ secteur: 1 });

const Site = mongoose.model("Site", siteSchema);

export default Site;
