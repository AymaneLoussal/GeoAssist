import User from "../models/User.js";

export const findUserById = (id) => User.findById(id);
export const findUserByEmailWithPassword = (email) => User.findOne({ email }).select("+password");
export const updateTechnician = (id, data) => User.findOneAndUpdate({ _id: id, role: "technicien" }, { $set: data }, { returnDocument: "after", runValidators: true });
