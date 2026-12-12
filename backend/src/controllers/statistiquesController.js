import { sectorStatistics } from "../services/statistiquesService.js";

export const getSectorStatistics = async (req, res) =>
  res.json(await sectorStatistics(req.user._id, req.query));
