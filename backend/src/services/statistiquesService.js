import { aggregateSectorStatistics } from "../repositories/interventionRepository.js";
import { httpError } from "../utils/httpError.js";

export const sectorStatistics = (clientId, query) => {
  const parseDate = (value) => {
    if (value === undefined) return null;
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? false : date;
  };
  const start = parseDate(query.debut);
  const lastDay = parseDate(query.fin);
  if (
    Object.keys(query).some((key) => !["debut", "fin"].includes(key)) ||
    start === false ||
    lastDay === false ||
    (start && lastDay && start > lastDay)
  ) {
    throw httpError(400, "Invalid date range");
  }
  const end = lastDay ? new Date(lastDay.getTime() + 86400000) : null;
  return aggregateSectorStatistics(clientId, start, end);
};
