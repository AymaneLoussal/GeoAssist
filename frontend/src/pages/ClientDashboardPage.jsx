import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useEffect, useState } from "react";
import { fetchSectorStatistics } from "../services/statistiquesService.js";

function ClientDashboardPage() {
  const { user } = useAuth();
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [statistics, setStatistics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = async (event) => {
    event?.preventDefault(); setLoading(true); setError("");
    const filters = {};
    if (start) filters.debut = start;
    if (end) filters.fin = end;
    try { setStatistics(await fetchSectorStatistics(filters)); }
    catch { setError("Impossible de charger les indicateurs. Vérifiez la période."); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">Rôle : {user?.role}</span>
      <h2 className="mt-3 text-xl font-semibold text-slate-900">Bienvenue, {user?.nom}</h2>
      <p className="mt-2 text-sm text-slate-600">Consultez vos sites et les secteurs actifs.</p>
      <Link to="/client/sites" className="mt-5 inline-block rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">Voir mes sites</Link>
      <section className="mt-8 border-t pt-6"><h3 className="text-lg font-semibold">Indicateurs par secteur</h3>
        <form onSubmit={load} className="my-4 flex flex-wrap items-end gap-3">
          <label>Du <input type="date" value={start} onChange={(event) => setStart(event.target.value)} className="rounded border px-2 py-1" /></label>
          <label>Au <input type="date" value={end} onChange={(event) => setEnd(event.target.value)} className="rounded border px-2 py-1" /></label>
          <button disabled={loading} className="rounded border px-3 py-1">Filtrer</button>
        </form>
        {loading && <p role="status">Chargement des indicateurs...</p>}
        {error && <p role="alert">{error}</p>}
        {!loading && !error && (statistics.length === 0 ? <p>Aucun indicateur pour cette période.</p> : <ul className="space-y-2">{statistics.map((item) => <li key={item.secteur._id}>{item.secteur.libelle}{!item.secteur.actif ? " (inactif)" : ""} — Total : {item.total} — Terminées : {item.terminees} — Moyenne : {item.moyenneMinutes === null ? "Non disponible" : `${item.moyenneMinutes.toFixed(1)} min`}</li>)}</ul>)}
      </section>
    </section>
  );
}

export default ClientDashboardPage;
