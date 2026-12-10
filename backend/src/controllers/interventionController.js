import { reportBreakdown } from "../services/interventionService.js";

export const createIntervention = async (req, res) => {
  const intervention = await reportBreakdown(req.body, req.user._id);
  res.status(201).json(intervention);
};
