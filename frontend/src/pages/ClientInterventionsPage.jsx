import { useEffect, useState } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import { fetchIntervention, fetchInterventions } from "../services/interventionService.js";
import { fetchSites } from "../services/siteService.js";
import InterventionNotes from "../components/InterventionNotes.jsx";
import InterventionHistory from "../components/InterventionHistory.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { STATUS_LABELS } from "../constants.js";

const statuses = Object.keys(STATUS_LABELS);

function ClientInterventionsPage() {
  const [items, setItems] = useState([]);
  const [allItems, setAllItems] = useState([]);
  const [sites, setSites] = useState([]);
  const [status, setStatus] = useState("");
  const [sector, setSector] = useState("");
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchInterventions({})
      .then((result) => {
        if (active) setAllItems(result);
      })
      .catch(() => {
        if (active) setError("Impossible de charger les signalements.");
      });
    fetchSites()
      .then((result) => {
        if (active) setSites(result);
      })
      .catch(() => {
        if (active) setError("Impossible de charger les sites.");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const filters = {};
    if (status) filters.statut = status;
    if (sector) filters.secteur = sector;
    setLoading(true);
    setError("");
    fetchInterventions(filters)
      .then((result) => {
        if (active) setItems(result);
      })
      .catch(() => {
        if (active) setError("Impossible de charger les signalements.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [status, sector]);

  const sectors = Array.from(
    new Map(
      allItems.filter((item) => item.secteur).map((item) => [item.secteur._id, item.secteur]),
    ).values(),
  );
  const showDetail = async (id) => {
    setError("");
    try {
      setDetail(await fetchIntervention(id));
    } catch {
      setError("Impossible de charger le détail.");
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-3xl font-semibold">Mes signalements</h2>
        <p className="mt-2 text-sm text-slate-500">Signalez une panne et suivez son traitement.</p>
      </div>
      <div className="flex flex-wrap gap-4 rounded-xl bg-white p-4 [&_select]:ml-2 [&_select]:rounded-lg [&_select]:bg-slate-100 [&_select]:px-3 [&_select]:py-2">
        <div>
          <label htmlFor="filter-status">Statut</label>{" "}
          <select
            id="filter-status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">Tous</option>
            {statuses.map((item) => (
              <option key={item} value={item}>
                {STATUS_LABELS[item]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="filter-sector">Secteur</label>{" "}
          <select
            id="filter-sector"
            value={sector}
            onChange={(event) => setSector(event.target.value)}
          >
            <option value="">Tous</option>
            {sectors.map((item) => (
              <option key={item._id} value={item._id}>
                {item.libelle}
                {!item.actif ? " (inactif)" : ""}
              </option>
            ))}
          </select>
        </div>
      </div>
      {error && <p role="alert">{error}</p>}
      {loading ? (
        <p role="status">Chargement...</p>
      ) : (
        <>
          {items.length === 0 ? (
            <p className="rounded-xl bg-white p-6">Aucun signalement.</p>
          ) : (
            <ul className="overflow-hidden rounded-xl bg-white">
              {items.map((item) => (
                <li
                  key={item._id}
                  className="grid gap-2 border-b border-slate-100 p-4 sm:grid-cols-3 sm:items-center"
                >
                  <button
                    type="button"
                    onClick={() => showDetail(item._id)}
                    className="text-left font-semibold text-blue-700 underline"
                  >
                    {item.titre}
                  </button>
                  <span className="text-sm text-slate-500">{item.site?.nom}</span>
                  <div>
                    <StatusBadge status={item.statut} />
                  </div>
                </li>
              ))}
            </ul>
          )}
          {(sites.length > 0 || items.length > 0) && (
            <MapContainer
              center={[
                (items[0]?.localisation || sites[0].localisation).coordinates[1],
                (items[0]?.localisation || sites[0].localisation).coordinates[0],
              ]}
              zoom={10}
              className="h-72 w-full rounded-xl"
              aria-label="Carte des signalements"
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution="OpenStreetMap contributors"
              />
              {sites.map((site) => (
                <CircleMarker
                  key={site._id}
                  center={[site.localisation.coordinates[1], site.localisation.coordinates[0]]}
                  radius={5}
                  pathOptions={{ color: "green" }}
                >
                  <Popup>Site : {site.nom}</Popup>
                </CircleMarker>
              ))}
              {items.map((item) => (
                <CircleMarker
                  key={item._id}
                  center={[item.localisation.coordinates[1], item.localisation.coordinates[0]]}
                  radius={8}
                >
                  <Popup>
                    {item.titre} — {item.site?.nom}
                  </Popup>
                </CircleMarker>
              ))}
            </MapContainer>
          )}
        </>
      )}
      {detail && (
        <article className="space-y-2 rounded-xl bg-white p-6">
          <h3 className="text-lg font-semibold">{detail.titre}</h3>
          <p>{detail.description}</p>
          <p>
            Site : {detail.site?.nom} — {detail.site?.adresse}
          </p>
          <p>Statut : {STATUS_LABELS[detail.statut]}</p>
          <div className="grid gap-6 lg:grid-cols-2">
            <InterventionHistory entries={detail.historiqueStatuts} />
            <InterventionNotes intervention={detail} onUpdated={() => showDetail(detail._id)} />
          </div>
        </article>
      )}
    </section>
  );
}

export default ClientInterventionsPage;
