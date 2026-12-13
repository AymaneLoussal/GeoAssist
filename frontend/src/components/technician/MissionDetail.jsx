import InterventionNotes from "../InterventionNotes.jsx";
import InterventionHistory from "../InterventionHistory.jsx";
import { STATUS_LABELS } from "../../constants.js";

function MissionDetail({ mission, onUpdated }) {
  return (
    <div className="mt-6">
      <h4 className="text-2xl font-semibold">{mission.titre}</h4>
      <p className="mt-1 text-sm text-slate-500">
        Détail de l'intervention et journal des événements.
      </p>
      <div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
        <div>
          <div className="mt-4 rounded-xl bg-white p-5">
            <h5 className="font-semibold">Informations de l’intervention</h5>
            <p className="mt-3 text-sm">{mission.description}</p>
            <p className="mt-2 text-sm text-slate-500">
              Site : {mission.site?.nom} — {mission.secteur?.libelle}
            </p>
            <p className="mt-2 text-sm">Statut : {STATUS_LABELS[mission.statut]}</p>
          </div>
          <InterventionNotes intervention={mission} onUpdated={onUpdated} />
        </div>
        <InterventionHistory entries={mission.historiqueStatuts} />
      </div>
    </div>
  );
}

export default MissionDetail;
