import {
  aggregateSectorStatistics,
  aggregateGlobalStatistics,
} from "../repositories/interventionRepository.js";
import { httpError } from "../utils/httpError.js";
import { hasOnlyKeys } from "../utils/validation.js";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export const parseDay = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return null;
  // Rejects dates that do not exist, such as 2026-02-30
  if (date.toISOString().slice(0, 10) !== value) return null;
  return date;
};

export const sectorStatistics = async (clientId, query) => {
  if (!hasOnlyKeys(query, ["debut", "fin"])) {
    throw httpError(400, "Invalid date range");
  }
  const start = query.debut === undefined ? null : parseDay(query.debut);
  const lastDay = query.fin === undefined ? null : parseDay(query.fin);
  if ((query.debut !== undefined && !start) || (query.fin !== undefined && !lastDay)) {
    throw httpError(400, "Invalid date range");
  }
  if (start && lastDay && start > lastDay) {
    throw httpError(400, "Invalid date range");
  }
  const end = lastDay ? new Date(lastDay.getTime() + ONE_DAY_MS) : null;
  const [secteurs, global] = await Promise.all([
    aggregateSectorStatistics(clientId, start, end),
    aggregateGlobalStatistics(clientId, start, end),
  ]);
  return { secteurs, global };
};
