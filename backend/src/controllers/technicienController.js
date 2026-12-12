import { setAvailability, setPosition } from "../services/technicienService.js";

export const updatePosition = async (req, res) =>
  res.json(await setPosition(req.user._id, req.body));
export const updateAvailability = async (req, res) =>
  res.json(await setAvailability(req.user._id, req.body));
