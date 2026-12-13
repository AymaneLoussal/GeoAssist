import { STATUS_LABELS } from "../constants.js";

function InterventionHistory({ entries }) {
  return (
    <section className="mt-4 rounded-xl bg-white p-5">
      <h4 className="font-semibold">Historique</h4>
      {entries.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">Aucun historique.</p>
      ) : (
        <ol className="mt-4 space-y-4">
          {entries.map((entry, index) => (
            <li key={index} className="border-l-2 border-blue-600 pl-4 text-sm">
              <span className="font-semibold">{STATUS_LABELS[entry.statut]}</span>
              <p className="mt-1 text-slate-500">
                {entry.acteur?.nom || "Utilisateur indisponible"} —{" "}
                {new Date(entry.date).toLocaleString()}
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export default InterventionHistory;
