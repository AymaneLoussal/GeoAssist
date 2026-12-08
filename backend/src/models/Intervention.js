import mongoose from "mongoose";
import geoPointSchema from "./geoPointSchema.js";

export const INTERVENTION_STATUTS = [
  "a_prendre_en_charge",
  "affectee",
  "en_cours",
  "terminee",
];

const noteSchema = new mongoose.Schema({
  auteur: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  texte: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 1000,
  },
  date: {
    type: Date,
    required: true,
    default: Date.now,
  },
});

const historiqueStatutSchema = new mongoose.Schema(
  {
    statut: {
      type: String,
      required: true,
      enum: INTERVENTION_STATUTS,
    },
    acteur: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { _id: false }
);

const interventionSchema = new mongoose.Schema(
  {
    titre: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 150,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 2000,
    },
    site: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Site",
      required: true,
    },
    secteur: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Secteur",
      required: true,
    },
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    technicien: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    localisation: {
      type: geoPointSchema,
      required: true,
    },
    statut: {
      type: String,
      required: true,
      enum: INTERVENTION_STATUTS,
      default: "a_prendre_en_charge",
    },
    notes: {
      type: [noteSchema],
      default: [],
    },
    historiqueStatuts: {
      type: [historiqueStatutSchema],
      default: [],
    },
    closedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

interventionSchema.index({ localisation: "2dsphere" });
interventionSchema.index(
  { technicien: 1 },
  {
    unique: true,
    partialFilterExpression: {
      technicien: { $type: "objectId" },
      statut: { $in: ["affectee", "en_cours"] },
    },
  }
);
interventionSchema.index({ client: 1, createdAt: -1 });
interventionSchema.index({ statut: 1, secteur: 1 });

const Intervention = mongoose.model("Intervention", interventionSchema);

export default Intervention;
