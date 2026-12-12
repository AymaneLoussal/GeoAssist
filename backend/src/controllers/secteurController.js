import { findSecteurs } from "../services/secteurService.js";
import { httpError } from "../utils/httpError.js";

export const getSecteurs = async (req, res) => {
  const actif = req.query.actif;
  if (actif !== undefined && actif !== "true" && actif !== "false") {
    throw httpError(400, "actif must be true or false");
  }
  const secteurs = await findSecteurs(actif !== "false");
  res.status(200).json(secteurs);
};
