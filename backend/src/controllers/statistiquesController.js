import { sectorStatistics } from "../services/statistiquesService.js";

export const getSectorStatistics = async (req, res) => {
  const statistics = await sectorStatistics(req.user._id, req.query);
  res.status(200).json(statistics);
};
