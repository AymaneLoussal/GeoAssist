import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useEffect, useState } from "react";
import {
  Circle,
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { updateAvailability, updatePosition } from "../services/technicienService.js";
import {
  fetchIntervention,
  fetchInterventions,
  fetchNearby,
  takeIntervention,
  updateInterventionStatus,
} from "../services/interventionService.js";
import InterventionNotes from "../components/InterventionNotes.jsx";
import InterventionHistory from "../components/InterventionHistory.jsx";
import StatusBadge from "../components/StatusBadge.jsx";

function SelectPosition({ position, onSelect }) {
  const map = useMap();
  useEffect(() => {
    if (position) map.setView([position[1], position[0]], map.getZoom());
  }, [map, position]);
  useMapEvents({ click: (event) => onSelect([event.latlng.lng, event.latlng.lat]) });
  return position ? (
    <CircleMarker
      center={[position[1], position[0]]}
      radius={8}
      pathOptions={{
        className: "technician-position-marker",
        pane: "markerPane",
        color: "white",
        weight: 3,
        fillColor: "#102b3f",
        fillOpacity: 1,
      }}
    >
      <Popup>Votre position</Popup>
    </CircleMarker>
  ) : null;
}

function isValidPosition(position) {
  return (
    Array.isArray(position) &&
    position.length === 2 &&
    Number.isFinite(position[0]) &&
    Number.isFinite(position[1]) &&
    position[0] >= -180 &&
    position[0] <= 180 &&
    position[1] >= -90 &&
    position[1] <= 90
  );
}

function TechnicianDashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [position, setPosition] = useState(user?.localisation?.coordinates || null);
  const [available, setAvailable] = useState(user?.disponible || false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [radius, setRadius] = useState("5");
  const [nearby, setNearby] = useState(null);
  const [missions, setMissions] = useState([]);
  const [missionDetail, setMissionDetail] = useState(null);
  const [section, setSection] = useState("recherche");
  const hasValidPosition = isValidPosition(position);
  const radiusInKilometers = Number(radius);
  const hasValidRadius =
    Number.isFinite(radiusInKilometers) && radiusInKilometers >= 0.1 && radiusInKilometers <= 50;

  const showMission = async (id) => {
    try {
      setMissionDetail(await fetchIntervention(id));
    } catch {
      setError("Impossible de charger la mission.");
    }
  };

  const loadMissions = async () => setMissions(await fetchInterventions({}));
  useEffect(() => {
    loadMissions().catch(() => setError("Impossible de charger les missions."));
  }, []);

  const savePosition = async () => {
    if (!position) {
      setError("Sélectionnez une position sur la carte.");
      return;
    }
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await updatePosition(position);
      setMessage("Position enregistrée.");
    } catch {
      setError("Impossible d'enregistrer la position.");
    } finally {
      setSaving(false);
    }
  };

  const locate = () => {
    setError("");
    if (!navigator.geolocation) {
      setError("GPS indisponible. Sélectionnez la position sur la carte.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setPosition([coords.longitude, coords.latitude]),
      () => setError("GPS refusé ou indisponible. Sélectionnez la position sur la carte."),
    );
  };

  const changeAvailability = async (event) => {
    const nextAvailable = event.target.checked;
    setAvailable(nextAvailable);
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const result = await updateAvailability(nextAvailable);
      setAvailable(result.disponible);
      setMessage("Disponibilité enregistrée.");
    } catch {
      setAvailable(!nextAvailable);
      setError("Impossible d'enregistrer la disponibilité.");
    } finally {
      setSaving(false);
    }
  };

  const search = async (event) => {
    event.preventDefault();
    if (!Number.isFinite(Number(radius)) || Number(radius) < 0.1 || Number(radius) > 50) {
      setError("Le rayon doit être compris entre 0,1 et 50 km.");
      return;
    }
    setSaving(true);
    setError("");
    setMessage("");
    try {
      setNearby(await fetchNearby(radius));
    } catch {
      setNearby(null);
      setError(
        "Recherche impossible : vérifiez votre position enregistrée, votre disponibilité et vos missions actives.",
      );
    } finally {
      setSaving(false);
    }
  };

  const take = async (id) => {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await takeIntervention(id, radius);
      setNearby(null);
      await loadMissions();
      setSection("missions");
      setMessage("Intervention prise en charge.");
    } catch (requestError) {
      setError(
        requestError.status === 409
          ? "Cette intervention n'est plus disponible ou se trouve hors du rayon."
          : "Impossible de prendre cette intervention.",
      );
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (id, status) => {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await updateInterventionStatus(id, status);
      await loadMissions();
      if (missionDetail?._id === id) await showMission(id);
      setMessage("Mission mise à jour.");
    } catch {
      setError("Impossible de modifier cette mission. Actualisez la page.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#f4f7fa] md:flex">
      <header className="bg-[#102b3f] text-white md:sticky md:top-0 md:flex md:h-screen md:w-60 md:shrink-0 md:flex-col">
        <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-5 md:h-full md:flex-col md:items-stretch md:justify-start md:py-8">
          <div>
            <p className="text-2xl font-semibold">GeoAssist</p>
            <h1 className="mt-1 text-xs uppercase text-slate-200">Espace Technicien</h1>
          </div>

          <div className="flex items-center gap-4 md:order-last md:mt-auto md:flex-col md:items-start">
            <div className="hidden text-right md:block md:text-left">
              <p className="text-sm font-medium">{user?.nom}</p>
              <p className="text-xs text-slate-300">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-white/10"
            >
              Se déconnecter
            </button>
          </div>
          <nav
            aria-label="Navigation technicien"
            className="flex w-full flex-wrap gap-1 border-t border-white/10 pt-3 md:mt-10 md:flex-col md:border-0"
          >
            <a
              href="#recherche"
              onClick={() => setSection("recherche")}
              aria-current={section === "recherche" ? "location" : undefined}
              className={`rounded-lg px-4 py-3 text-sm font-medium ${section === "recherche" ? "bg-blue-600" : "hover:bg-white/10"}`}
            >
              Recherche à proximité
            </a>
            <a
              href="#missions"
              onClick={() => setSection("missions")}
              aria-current={section === "missions" ? "location" : undefined}
              className={`rounded-lg px-4 py-3 text-sm font-medium ${section === "missions" ? "bg-blue-600" : "hover:bg-white/10"}`}
            >
              Mes missions
            </a>
          </nav>
        </div>
      </header>

      <div className="min-w-0 flex-1">
        <div className="hidden h-[76px] items-center justify-between bg-white px-8 text-sm text-slate-500 md:flex">
          <span>
            GeoAssist / {section === "missions" ? "Mes missions" : "Recherche à proximité"}
          </span>
          <span className="font-semibold text-slate-800">{user?.nom}</span>
        </div>
        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
          {message && (
            <p role="status" className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
              {message}
            </p>
          )}
          {error && (
            <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}
          <section id="recherche" className={section === "recherche" ? "space-y-6" : "hidden"}>
            <div>
              <h2 className="text-3xl font-semibold text-slate-900">Interventions à proximité</h2>
              <p className="mt-2 text-sm text-slate-500">
                Trouvez les demandes disponibles autour de votre dernière position.
              </p>
            </div>
            <div className="flex flex-wrap items-end gap-4 rounded-xl bg-white p-5">
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={available}
                  onChange={changeAvailability}
                  disabled={saving}
                  className="h-4 w-4 accent-[#087f78]"
                />{" "}
                Disponible
              </label>
              <button
                type="button"
                onClick={locate}
                className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Utiliser ma position GPS
              </button>
              <a
                href="#carte-position"
                className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Choisir sur la carte
              </a>
              <form onSubmit={search} className="flex flex-wrap items-end gap-3">
                <label htmlFor="radius" className="text-sm text-slate-600">
                  Rayon en kilomètres{" "}
                  <input
                    id="radius"
                    type="number"
                    min="0.1"
                    max="50"
                    step="0.1"
                    value={radius}
                    onChange={(event) => setRadius(event.target.value)}
                    className="ml-2 w-20 rounded-lg bg-[#f4f7fa] px-3 py-2"
                  />
                </label>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  Rechercher
                </button>
              </form>
            </div>
            <div className="grid items-start gap-5 lg:grid-cols-[3fr_2fr]">
              <div id="carte-position" className="min-w-0 rounded-xl bg-white p-4">
                <MapContainer
                  center={hasValidPosition ? [position[1], position[0]] : [33.5731, -7.5898]}
                  zoom={11}
                  className="h-80 w-full rounded-xl lg:h-[480px]"
                  aria-label="Carte de position technicien"
                >
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution="OpenStreetMap contributors"
                  />
                  {hasValidPosition && hasValidRadius && (
                    <Circle
                      center={[position[1], position[0]]}
                      radius={radiusInKilometers * 1000}
                      pathOptions={{
                        className: "technician-search-radius",
                        color: "#087f78",
                        weight: 2,
                        dashArray: "7 7",
                        fillColor: "#087f78",
                        fillOpacity: 0.1,
                      }}
                    />
                  )}
                  {nearby?.map((item) => (
                    <CircleMarker
                      key={item._id}
                      center={[
                        item.site.localisation.coordinates[1],
                        item.site.localisation.coordinates[0],
                      ]}
                      radius={11}
                      pathOptions={{
                        className: "nearby-intervention-marker",
                        color: "white",
                        weight: 2,
                        fillColor: "#0d9488",
                        fillOpacity: 1,
                      }}
                    >
                      <Popup>
                        {item.titre} — {item.distance.toFixed(2)} km
                      </Popup>
                    </CircleMarker>
                  ))}
                  <SelectPosition
                    position={hasValidPosition ? position : null}
                    onSelect={setPosition}
                  />
                </MapContainer>
                <div
                  className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600"
                  aria-live="polite"
                >
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 rounded-full border-2 border-white bg-[#102b3f] shadow-sm"
                    />
                    Votre position
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span aria-hidden="true" className="h-3 w-3 rounded-full bg-[#0d9488]" />
                    Interventions proches
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="w-6 border-t-2 border-dashed border-[#087f78]"
                    />
                    Zone de recherche :{" "}
                    {hasValidRadius ? `${radiusInKilometers} km` : "rayon invalide"}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-500">
                  {hasValidPosition
                    ? `Latitude : ${position[1].toFixed(5)}, longitude : ${position[0].toFixed(5)}`
                    : "Aucune position valide. Utilisez le GPS ou sélectionnez un point sur la carte pour visualiser votre zone de recherche."}
                </p>
                <button
                  type="button"
                  onClick={savePosition}
                  disabled={saving}
                  className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  Enregistrer la position
                </button>
              </div>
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
                          onClick={() => take(item._id)}
                          className="mt-3 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                          Prendre en charge
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>
          <section id="missions" className={section === "missions" ? "scroll-mt-4" : "hidden"}>
            <h3 className="text-2xl font-semibold">Mes missions</h3>
            <p className="mt-2 text-sm text-slate-500">
              Consultez vos missions et effectuez les transitions autorisées.
            </p>
            {missions.length === 0 ? (
              <p className="mt-4 rounded-xl bg-white p-5 text-sm text-slate-500">Aucune mission.</p>
            ) : (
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
                          onClick={() => showMission(mission._id)}
                          className="font-semibold text-blue-700 underline"
                        >
                          {mission.titre}
                        </button>{" "}
                        — <StatusBadge status={mission.statut} />
                      </span>
                      <p className="mt-2 text-sm text-slate-500">
                        {mission.site?.nom}{" "}
                        {mission.secteur?.libelle && `· ${mission.secteur.libelle}`}
                      </p>
                    </div>
                    {mission.statut === "affectee" && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => changeStatus(mission._id, "en_cours")}
                        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
                      >
                        Démarrer
                      </button>
                    )}{" "}
                    {mission.statut === "en_cours" && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => changeStatus(mission._id, "terminee")}
                        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
                      >
                        Terminer
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {missionDetail && (
              <div className="mt-6">
                <h4 className="text-2xl font-semibold">{missionDetail.titre}</h4>
                <p className="mt-1 text-sm text-slate-500">
                  Détail de l'intervention et journal des événements.
                </p>
                <div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
                  <div>
                    <div className="mt-4 rounded-xl bg-white p-5">
                      <h5 className="font-semibold">Informations de l’intervention</h5>
                      <p className="mt-3 text-sm">{missionDetail.description}</p>
                      <p className="mt-2 text-sm text-slate-500">
                        Site : {missionDetail.site?.nom} — {missionDetail.secteur?.libelle}
                      </p>
                      <p className="mt-2 text-sm">Statut : {missionDetail.statut}</p>
                    </div>
                    <InterventionNotes
                      intervention={missionDetail}
                      onUpdated={() => showMission(missionDetail._id)}
                    />
                  </div>
                  <InterventionHistory entries={missionDetail.historiqueStatuts} />
                </div>
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}

export default TechnicianDashboardPage;
