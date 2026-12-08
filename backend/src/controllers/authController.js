import { loginUser } from "../services/authService.js";

export const login = async (req, res) => {
  const { email, password } = req.body;
  const result = await loginUser(email, password);
  res.status(200).json(result);
};

export const getMe = (req, res) => {
  res.status(200).json({ user: req.user });
};
