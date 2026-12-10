import { findSecteursByStatus } from "../repositories/secteurRepository.js";

export const findSecteurs = (actif) => findSecteursByStatus(actif);
