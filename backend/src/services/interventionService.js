import mongoose from "mongoose";
import { lockSiteForIntervention } from "./interventionSiteService.js";
import { findSecteurById } from "../repositories/secteurRepository.js";
import {
  createIntervention,
  findInterventions,
  findIntervention,
  technicianHasActiveMission,
  findNearbyInterventions,
  findAvailableIntervention,
  assignIntervention,
  transitionIntervention,
  appendNote,
} from "../repositories/interventionRepository.js";
import { lockTechnician } from "../repositories/userRepository.js";
import { INTERVENTION_STATUTS } from "../models/Intervention.js";
import { httpError } from "../utils/httpError.js";

export const prepareAssignment = (technician, hasActiveMission, date = new Date()) => {
  if (!technician?.disponible || !technician.localisation || hasActiveMission) return null;
  return {
    statut: "affectee",
    technicien: technician._id,
    history: { statut: "affectee", acteur: technician._id, date },
  };
};

export const previousStatusFor = (next) =>
  ({ en_cours: "affectee", terminee: "en_cours" })[next] || null;

export const addNote = async (id, user, data) => {
  if (
    !mongoose.isValidObjectId(id) ||
    !data ||
    Object.keys(data).length !== 1 ||
    typeof data.texte !== "string" ||
    !data.texte.trim() ||
    data.texte.trim().length > 1000
  ) {
    throw httpError(400, "Invalid note");
  }
  const result = await appendNote(id, user._id, user.role, data.texte.trim());
  if (!result) {
    throw httpError(409, "Intervention unavailable or closed");
  }
  return result.notes[result.notes.length - 1];
};

export const changeStatus = async (id, technicianId, data) => {
  if (
    !mongoose.isValidObjectId(id) ||
    !data ||
    Object.keys(data).length !== 1 ||
    !["en_cours", "terminee"].includes(data.statut)
  ) {
    throw httpError(400, "Invalid status data");
  }
  const previous = previousStatusFor(data.statut);
  const result = await transitionIntervention(id, technicianId, previous, data.statut, new Date());
  if (!result) {
    throw httpError(409, "Invalid transition or intervention unavailable");
  }
  return result;
};

export const takeIntervention = async (id, technicianId, data) => {
  if (
    !mongoose.isValidObjectId(id) ||
    !data ||
    Object.keys(data).length !== 1 ||
    typeof data.rayon !== "number" ||
    !Number.isFinite(data.rayon) ||
    data.rayon < 0.1 ||
    data.rayon > 50
  ) {
    throw httpError(400, "Invalid assignment data");
  }
  const conflict = () => httpError(409, "Intervention unavailable or outside radius");
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      const technician = await lockTechnician(technicianId, session);
      const assignment = prepareAssignment(
        technician,
        await technicianHasActiveMission(technicianId, session),
      );
      if (!assignment) throw conflict();
      const intervention = await findAvailableIntervention(id, session);
      if (!intervention) throw conflict();
      const [lon1, lat1] = technician.localisation.coordinates.map(
        (value) => (value * Math.PI) / 180,
      );
      const [lon2, lat2] = intervention.localisation.coordinates.map(
        (value) => (value * Math.PI) / 180,
      );
      const a = Math.min(
        1,
        Math.sin((lat2 - lat1) / 2) ** 2 +
          Math.cos(lat1) * Math.cos(lat2) * Math.sin((lon2 - lon1) / 2) ** 2,
      );
      const distance = 6371.0088 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      if (distance > data.rayon) throw conflict();
      result = await assignIntervention(id, assignment, session);
      if (!result) throw conflict();
    });
    return result;
  } catch (error) {
    if (error.code === 11000) throw conflict();
    throw error;
  } finally {
    await session.endSession();
  }
};

export const searchNearby = async (user, query) => {
  const radius = Number(query.rayon);
  if (
    Object.keys(query).length !== 1 ||
    typeof query.rayon !== "string" ||
    !query.rayon.trim() ||
    !Number.isFinite(radius) ||
    radius < 0.1 ||
    radius > 50
  ) {
    throw httpError(400, "Invalid radius");
  }
  if (!user.disponible || !user.localisation || (await technicianHasActiveMission(user._id))) {
    throw httpError(409, "Technician must be available, located and without an active mission");
  }
  return findNearbyInterventions(
    { type: "Point", coordinates: user.localisation.coordinates },
    radius,
  );
};

export const listInterventions = async (user, query) => {
  if (
    Object.keys(query).some((key) => !["statut", "secteur"].includes(key)) ||
    (query.statut && !INTERVENTION_STATUTS.includes(query.statut)) ||
    (query.secteur &&
      (typeof query.secteur !== "string" || !mongoose.isValidObjectId(query.secteur)))
  ) {
    throw httpError(400, "Invalid intervention filters");
  }
  const filter = user.role === "client" ? { client: user._id } : { technicien: user._id };
  if (query.statut) filter.statut = query.statut;
  if (query.secteur) filter.secteur = query.secteur;
  return findInterventions(filter);
};

export const getIntervention = async (user, id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw httpError(400, "Invalid intervention id");
  }
  const filter =
    user.role === "client" ? { _id: id, client: user._id } : { _id: id, technicien: user._id };
  const intervention = await findIntervention(filter);
  if (!intervention) {
    throw httpError(404, "Intervention not found");
  }
  return intervention;
};

export const reportBreakdown = async (data, clientId) => {
  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data) ||
    Object.keys(data).some((key) => !["titre", "description", "site"].includes(key)) ||
    typeof data.titre !== "string" ||
    data.titre.trim().length < 3 ||
    data.titre.trim().length > 150 ||
    typeof data.description !== "string" ||
    data.description.trim().length < 5 ||
    data.description.trim().length > 2000 ||
    typeof data.site !== "string" ||
    !mongoose.isValidObjectId(data.site)
  ) {
    throw httpError(400, "Invalid intervention data");
  }
  const session = await mongoose.startSession();
  try {
    let intervention;
    await session.withTransaction(async () => {
      const site = await lockSiteForIntervention(data.site, clientId, session);
      if (!site) {
        throw httpError(404, "Site not found");
      }
      const secteur = await findSecteurById(site.secteur, session);
      if (!secteur || !secteur.actif) {
        throw httpError(400, "Site sector is inactive or unavailable");
      }
      const date = new Date();
      intervention = await createIntervention(
        {
          titre: data.titre.trim(),
          description: data.description.trim(),
          site: site._id,
          secteur: site.secteur,
          client: clientId,
          localisation: site.localisation,
          statut: "a_prendre_en_charge",
          technicien: null,
          closedAt: null,
          historiqueStatuts: [{ statut: "a_prendre_en_charge", acteur: clientId, date }],
        },
        session,
      );
    });
    return intervention;
  } finally {
    await session.endSession();
  }
};
