import { useEffect, useState } from "react";
import { fetchSectorStatistics } from "../services/statistiquesService.js";
import { fetchInterventions } from "../services/interventionService.js";
import { resolutionAverage } from "../services/resolutionAverage.js";

function ClientDashboardPage() {
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [statistics, setStatistics] = useState([]);
  const [average, setAverage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = async (event) => {
    event?.preventDefault();
    setLoading(true);
    setError("");
    const filters = {};
    if (start) filters.debut = start;
    if (end) filters.fin = end;
    try {
      const [sectors, interventions] = await Promise.all([
        fetchSectorStatistics(filters),
        fetchInterventions({}),
      ]);
      setStatistics(sectors);
      setAverage(resolutionAverage(interventions, start, end));
    } catch {
      setError("Impossible de charger les indicateurs. Vérifiez la période.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
  }, []);
  const total = statistics.reduce((sum, item) => sum + item.total, 0);
  const completed = statistics.reduce((sum, item) => sum + item.terminees, 0);
  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-3xl font-semibold text-slate-900">Tableau de bord</h2>
        <p className="mt-2 text-sm text-slate-500">
          Suivez les interventions et les délais de résolution de vos sites.
        </p>
      </div>
      <section>
        <h3 className="sr-only">Indicateurs par secteur</h3>
        <form onSubmit={load} className="my-4 flex flex-wrap items-end gap-3">
          <label>
            Du{" "}
            <input
              type="date"
              value={start}
              onChange={(event) => setStart(event.target.value)}
              className="rounded border px-2 py-1"
            />
          </label>
          <label>
            Au{" "}
            <input
              type="date"
              value={end}
              onChange={(event) => setEnd(event.target.value)}
              className="rounded border px-2 py-1"
            />
          </label>
          <button
            disabled={loading}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            Filtrer
          </button>
        </form>
        {loading && <p role="status">Chargement des indicateurs...</p>}
        {error && <p role="alert">{error}</p>}
        {!loading && !error && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                ["Total interventions", total],
                ["Terminées", completed],
                ["Délai moyen", average === null ? "Non disponible" : `${average.toFixed(1)} min`],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-white p-5">
                  <p className="text-sm text-slate-500">{label}</p>
                  <p className="mt-2 text-3xl font-semibold">{value}</p>
                  <p className="mt-2 text-xs text-slate-500">Période sélectionnée</p>
                </div>
              ))}
            </div>
            <div className="mt-6 rounded-xl bg-white p-6">
              <h3 className="text-lg font-semibold">Performance par secteur</h3>
              <p className="mt-1 text-sm text-slate-500">
                Total / Terminées · période sélectionnée
              </p>
              {statistics.length === 0 ? (
                <p className="mt-4">Aucun indicateur pour cette période.</p>
              ) : (
                <ul className="mt-6 space-y-5">
                  {statistics.map((item) => (
                    <li
                      key={item.secteur._id}
                      className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-center"
                    >
                      <div className="h-3 overflow-hidden rounded bg-slate-100">
                        <div
                          className="h-full rounded bg-blue-600"
                          style={{ width: `${total ? (item.total / total) * 100 : 0}%` }}
                        />
                      </div>
                      <span className="text-sm text-slate-600">
                        {item.secteur.libelle}
                        {!item.secteur.actif ? " (inactif)" : ""} — Total : {item.total} — Terminées
                        : {item.terminees} — Moyenne :{" "}
                        {item.moyenneMinutes === null
                          ? "Non disponible"
                          : `${item.moyenneMinutes.toFixed(1)} min`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </section>
    </section>
  );
}

export default ClientDashboardPage;
