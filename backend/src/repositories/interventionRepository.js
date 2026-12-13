import mongoose from "mongoose";
import Intervention from "../models/Intervention.js";

export const findSitesWithInterventions = (siteIds) =>
  Intervention.distinct("site", { site: { $in: siteIds } });

export const interventionExistsForSite = (siteId, session = null) =>
  Intervention.exists({ site: siteId }).session(session);

export const createIntervention = async (data, session) => {
  const [intervention] = await Intervention.create([data], { session });
  return intervention;
};

export const findInterventions = (filter) =>
  Intervention.find(filter)
    .populate("site", "nom adresse localisation")
    .populate("secteur", "libelle actif")
    .sort({ createdAt: -1 })
    .lean();

export const findIntervention = (filter) =>
  Intervention.findOne(filter)
    .populate("site", "nom adresse localisation")
    .populate("secteur", "libelle actif")
    .populate("historiqueStatuts.acteur", "nom role")
    .populate("notes.auteur", "nom role")
    .lean();

export const technicianHasActiveMission = (technicien, session = null) =>
  Intervention.exists({ technicien, statut: { $in: ["affectee", "en_cours"] } }).session(session);

// Same $geoNear distance as the nearby search, limited to one available intervention
export const findAvailableInterventionWithinRadius = async (id, position, radiusKm, session) => {
  const [intervention] = await Intervention.aggregate([
    {
      $geoNear: {
        near: position,
        key: "localisation",
        distanceField: "distanceMeters",
        maxDistance: radiusKm * 1000,
        spherical: true,
        query: {
          _id: new mongoose.Types.ObjectId(id),
          statut: "a_prendre_en_charge",
          technicien: null,
        },
      },
    },
  ]).session(session);
  return intervention || null;
};

export const assignIntervention = (id, assignment, session) =>
  Intervention.findOneAndUpdate(
    { _id: id, statut: "a_prendre_en_charge", technicien: null },
    {
      $set: { statut: assignment.statut, technicien: assignment.technicien },
      $push: { historiqueStatuts: assignment.history },
    },
    { session, returnDocument: "after", runValidators: true },
  );

export const transitionIntervention = (id, technicien, previousStatus, nextStatus, date) =>
  Intervention.findOneAndUpdate(
    { _id: id, technicien, statut: previousStatus },
    {
      $set: { statut: nextStatus, ...(nextStatus === "terminee" ? { closedAt: date } : {}) },
      $push: { historiqueStatuts: { statut: nextStatus, acteur: technicien, date } },
    },
    { returnDocument: "after", runValidators: true },
  );

export const appendNote = (id, userId, role, texte) =>
  Intervention.findOneAndUpdate(
    { _id: id, [role === "client" ? "client" : "technicien"]: userId, statut: { $ne: "terminee" } },
    { $push: { notes: { auteur: userId, texte, date: new Date() } } },
    { returnDocument: "after", runValidators: true },
  );

export const findNearbyInterventions = (position, radiusKm) =>
  Intervention.aggregate([
    {
      $geoNear: {
        near: position,
        key: "localisation",
        distanceField: "distanceMeters",
        maxDistance: radiusKm * 1000,
        spherical: true,
        query: { statut: "a_prendre_en_charge", technicien: null },
      },
    },
    { $limit: 5 },
    { $lookup: { from: "sites", localField: "site", foreignField: "_id", as: "site" } },
    { $unwind: "$site" },
    { $lookup: { from: "secteurs", localField: "secteur", foreignField: "_id", as: "secteur" } },
    { $unwind: "$secteur" },
    {
      $project: {
        titre: 1,
        "site._id": 1,
        "site.nom": 1,
        "site.localisation": 1,
        "secteur._id": 1,
        "secteur.libelle": 1,
        distance: { $divide: ["$distanceMeters", 1000] },
      },
    },
  ]);

// Interventions of one client, reported during the period [start, end)
const buildPeriodFilter = (client, start, end) => {
  const filter = { client };
  if (start || end)
    filter.createdAt = { ...(start ? { $gte: start } : {}), ...(end ? { $lt: end } : {}) };
  return filter;
};

// Used by both statistics pipelines; $avg ignores the null of unfinished interventions
const statisticsFields = {
  total: { $sum: 1 },
  terminees: { $sum: { $cond: [{ $eq: ["$statut", "terminee"] }, 1, 0] } },
  moyenneMinutes: {
    $avg: {
      $cond: [
        { $and: [{ $eq: ["$statut", "terminee"] }, { $ne: ["$closedAt", null] }] },
        { $divide: [{ $subtract: ["$closedAt", "$createdAt"] }, 60000] },
        null,
      ],
    },
  },
};

export const aggregateGlobalStatistics = async (client, start, end) => {
  const [result] = await Intervention.aggregate([
    { $match: buildPeriodFilter(client, start, end) },
    { $group: { _id: null, ...statisticsFields } },
    { $project: { _id: 0, total: 1, terminees: 1, moyenneMinutes: 1 } },
  ]);
  return result || { total: 0, terminees: 0, moyenneMinutes: null };
};

export const aggregateSectorStatistics = (client, start, end) => {
  return Intervention.aggregate([
    { $match: buildPeriodFilter(client, start, end) },
    { $group: { _id: "$secteur", ...statisticsFields } },
    { $lookup: { from: "secteurs", localField: "_id", foreignField: "_id", as: "secteur" } },
    { $unwind: "$secteur" },
    {
      $project: {
        _id: 0,
        secteur: { _id: "$secteur._id", libelle: "$secteur.libelle", actif: "$secteur.actif" },
        total: 1,
        terminees: 1,
        moyenneMinutes: 1,
      },
    },
    { $sort: { "secteur.libelle": 1 } },
  ]);
};
