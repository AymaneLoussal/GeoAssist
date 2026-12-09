import User from "../models/User.js";

export const findUserById = (id) => User.findById(id);
export const findUserByEmailWithPassword = (email) => User.findOne({ email }).select("+password");
