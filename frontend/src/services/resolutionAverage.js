export function resolutionAverage(interventions, start, end) {
  const startTime = start ? Date.parse(`${start}T00:00:00.000Z`) : -Infinity;
  const endTime = end ? Date.parse(`${end}T00:00:00.000Z`) + 86400000 : Infinity;
  let duration = 0;
  let count = 0;

  for (const intervention of interventions) {
    if (intervention.statut !== "terminee" || !intervention.closedAt || !intervention.createdAt)
      continue;
    const created = Date.parse(intervention.createdAt);
    const closed = Date.parse(intervention.closedAt);
    if (
      !Number.isFinite(created) ||
      !Number.isFinite(closed) ||
      created < startTime ||
      created >= endTime
    )
      continue;
    duration += (closed - created) / 60000;
    count += 1;
  }

  return count ? duration / count : null;
}
