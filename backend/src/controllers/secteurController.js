import { findSecteurs } from "../services/secteurService.js";

export const getSecteurs = async (req, res) => {
  const secteurs = await findSecteurs(req.query);
  res.status(200).json(secteurs);
};
