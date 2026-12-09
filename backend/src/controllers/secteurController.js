import { findSecteurs } from "../services/secteurService.js";

export const getSecteurs = async (req, res) => {
  const actif = req.query.actif;
  if (actif !== undefined && actif !== "true" && actif !== "false") {
    const error = new Error("actif must be true or false");
    error.statusCode = 400;
    throw error;
  }
  const secteurs = await findSecteurs(actif !== "false");
  res.status(200).json(secteurs);
};
