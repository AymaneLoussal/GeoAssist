import Secteur from "../models/Secteur.js";

export const findSecteurs = (actif) => Secteur.find({ actif }).sort({ libelle: 1 });
