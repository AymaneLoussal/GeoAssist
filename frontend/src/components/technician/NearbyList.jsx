function NearbyList({ nearby, saving, onTake }) {
  return (
    <div className="rounded-xl bg-white p-5">
      <h3 className="font-semibold">
        {nearby ? `${nearby.length} résultats / 5 maximum` : "Interventions disponibles"}
      </h3>
      {!nearby ? (
        <p className="mt-4 text-sm text-slate-500">
          Lancez une recherche pour afficher les interventions proches.
        </p>
      ) : nearby.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">Aucune intervention proche.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {nearby.map((item) => (
            <li key={item._id} className="rounded-lg bg-[#f4f7fa] p-4">
              <p className="font-semibold">{item.titre}</p>
              <p className="mt-1 text-sm text-slate-500">
                {item.site.nom} — {item.secteur.libelle} — {item.distance.toFixed(2)} km
              </p>
              <button
                type="button"
                disabled={saving}
                onClick={() => onTake(item._id)}
                className="mt-3 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                Prendre en charge
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default NearbyList;
