import { setAvailability, setPosition } from "../services/technicienService.js";

export const updatePosition = async (req, res) => {
  const technician = await setPosition(req.user._id, req.body);
  res.status(200).json(technician);
};

export const updateAvailability = async (req, res) => {
  const technician = await setAvailability(req.user._id, req.body);
  res.status(200).json(technician);
};
