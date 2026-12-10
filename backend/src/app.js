import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import authRoutes from "./routes/authRoutes.js";
import secteurRoutes from "./routes/secteurRoutes.js";
import siteRoutes from "./routes/siteRoutes.js";
import interventionRoutes from "./routes/interventionRoutes.js";
import technicienRoutes from "./routes/technicienRoutes.js";
import statistiquesRoutes from "./routes/statistiquesRoutes.js";
import { notFound, errorHandler } from "./middlewares/errorMiddleware.js";

const app = express();

const corsOptions = process.env.CLIENT_URL
  ? { origin: process.env.CLIENT_URL, credentials: true }
  : {};

app.use(cors(corsOptions));
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    message: "GeoAssist API is running",
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/secteurs", secteurRoutes);
app.use("/api/sites", siteRoutes);
app.use("/api/interventions", interventionRoutes);
app.use("/api/techniciens", technicienRoutes);
app.use("/api/statistiques", statistiquesRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
