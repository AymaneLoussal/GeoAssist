import { findSecteursByStatus } from "../repositories/secteurRepository.js";
import { httpError } from "../utils/httpError.js";

// Without the actif filter, only active sectors are returned
export const findSecteurs = (query) => {
  const { actif } = query;
  if (actif !== undefined && actif !== "true" && actif !== "false") {
    throw httpError(400, "actif must be true or false");
  }
  return findSecteursByStatus(actif !== "false");
};
