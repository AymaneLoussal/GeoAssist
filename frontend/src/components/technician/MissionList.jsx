import StatusBadge from "../StatusBadge.jsx";

function MissionList({ missions, saving, onShow, onChangeStatus }) {
  if (missions.length === 0) {
    return <p className="mt-4 rounded-xl bg-white p-5 text-sm text-slate-500">Aucune mission.</p>;
  }

  return (
    <ul className="mt-4 space-y-3">
      {missions.map((mission) => (
        <li
          key={mission._id}
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-white p-5"
        >
          <div>
            <p className="mb-2 text-xs font-semibold uppercase text-blue-700">
              {mission.statut === "terminee" ? "Mission terminée" : "Mission active"}
            </p>
            <span>
              <button
                type="button"
                onClick={() => onShow(mission._id)}
                className="font-semibold text-blue-700 underline"
              >
                {mission.titre}
              </button>{" "}
              — <StatusBadge status={mission.statut} />
            </span>
            <p className="mt-2 text-sm text-slate-500">
              {mission.site?.nom} {mission.secteur?.libelle && `· ${mission.secteur.libelle}`}
            </p>
          </div>
          {mission.statut === "affectee" && (
            <button
              type="button"
              disabled={saving}
              onClick={() => onChangeStatus(mission._id, "en_cours")}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Démarrer
            </button>
          )}{" "}
          {mission.statut === "en_cours" && (
            <button
              type="button"
              disabled={saving}
              onClick={() => onChangeStatus(mission._id, "terminee")}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Terminer
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

export default MissionList;
