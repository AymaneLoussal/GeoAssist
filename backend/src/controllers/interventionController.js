import {
  reportBreakdown,
  listInterventions,
  getIntervention,
  searchNearby,
  takeIntervention,
  changeStatus,
  addNote,
} from "../services/interventionService.js";

export const getInterventions = async (req, res) => {
  const interventions = await listInterventions(req.user, req.query);
  res.status(200).json(interventions);
};

export const getInterventionDetail = async (req, res) => {
  const intervention = await getIntervention(req.user, req.params.id);
  res.status(200).json(intervention);
};

export const getNearbyInterventions = async (req, res) => {
  const interventions = await searchNearby(req.user, req.query);
  res.status(200).json(interventions);
};

export const acceptIntervention = async (req, res) => {
  const intervention = await takeIntervention(req.params.id, req.user._id, req.body);
  res.status(200).json(intervention);
};

export const updateInterventionStatus = async (req, res) => {
  const intervention = await changeStatus(req.params.id, req.user._id, req.body);
  res.status(200).json(intervention);
};

export const createInterventionNote = async (req, res) => {
  const note = await addNote(req.params.id, req.user, req.body);
  res.status(201).json(note);
};

export const createIntervention = async (req, res) => {
  const intervention = await reportBreakdown(req.body, req.user._id);
  res.status(201).json(intervention);
};
