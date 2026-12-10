import { reportBreakdown, listInterventions, getIntervention, searchNearby, takeIntervention, changeStatus } from "../services/interventionService.js";

export const list = async (req, res) => res.json(await listInterventions(req.user, req.query));
export const detail = async (req, res) => res.json(await getIntervention(req.user, req.params.id));
export const nearby = async (req, res) => res.json(await searchNearby(req.user, req.query));
export const take = async (req, res) => res.json(await takeIntervention(req.params.id, req.user._id, req.body));
export const status = async (req, res) => res.json(await changeStatus(req.params.id, req.user._id, req.body));

export const createIntervention = async (req, res) => {
  const intervention = await reportBreakdown(req.body, req.user._id);
  res.status(201).json(intervention);
};
