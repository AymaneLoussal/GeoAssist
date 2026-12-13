import User from "../models/User.js";

export const findUserById = (id) => User.findById(id);
export const findUserByEmailWithPassword = (email) => User.findOne({ email }).select("+password");
export const updateTechnician = (id, data) =>
  User.findOneAndUpdate(
    { _id: id, role: "technicien" },
    { $set: data },
    { returnDocument: "after", runValidators: true },
  );
// Writes the technician inside the transaction so two concurrent assignments
// by the same technician conflict and MongoDB retries one of them
export const lockTechnician = (id, session) =>
  User.findOneAndUpdate(
    { _id: id, role: "technicien" },
    { $inc: { __v: 1 } },
    { session, returnDocument: "after" },
  );
