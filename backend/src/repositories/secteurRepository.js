import Secteur from "../models/Secteur.js";

export const findSecteursByStatus = (actif) => Secteur.find({ actif }).sort({ libelle: 1 });
export const findSecteurById = (id, session = null) => Secteur.findById(id).session(session);
