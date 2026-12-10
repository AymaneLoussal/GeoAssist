import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useEffect, useState } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { updateAvailability, updatePosition } from "../services/technicienService.js";
import { fetchIntervention, fetchInterventions, fetchNearby, takeIntervention, updateInterventionStatus } from "../services/interventionService.js";
import InterventionNotes from "../components/InterventionNotes.jsx";
import InterventionHistory from "../components/InterventionHistory.jsx";

function SelectPosition({ position, onSelect }) {
  const map = useMap();
  useEffect(() => { if (position) map.setView([position[1], position[0]], map.getZoom()); }, [map, position]);
  useMapEvents({ click: (event) => onSelect([event.latlng.lng, event.latlng.lat]) });
  return position ? <CircleMarker center={[position[1], position[0]]} radius={8} /> : null;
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

  const showMission = async (id) => {
    try { setMissionDetail(await fetchIntervention(id)); }
    catch { setError("Impossible de charger la mission."); }
  };

  const loadMissions = async () => setMissions(await fetchInterventions({}));
  useEffect(() => { loadMissions().catch(() => setError("Impossible de charger les missions.")); }, []);

  const savePosition = async () => {
    if (!position) { setError("Sélectionnez une position sur la carte."); return; }
    setSaving(true); setError(""); setMessage("");
    try { await updatePosition(position); setMessage("Position enregistrée."); }
    catch { setError("Impossible d'enregistrer la position."); }
    finally { setSaving(false); }
  };

  const locate = () => {
    setError("");
    if (!navigator.geolocation) { setError("GPS indisponible. Sélectionnez la position sur la carte."); return; }
    navigator.geolocation.getCurrentPosition(({ coords }) => setPosition([coords.longitude, coords.latitude]), () => setError("GPS refusé ou indisponible. Sélectionnez la position sur la carte."));
  };

  const changeAvailability = async (event) => {
    const nextAvailable = event.target.checked;
    setAvailable(nextAvailable);
    setSaving(true); setError(""); setMessage("");
    try { const result = await updateAvailability(nextAvailable); setAvailable(result.disponible); setMessage("Disponibilité enregistrée."); }
    catch { setAvailable(!nextAvailable); setError("Impossible d'enregistrer la disponibilité."); }
    finally { setSaving(false); }
  };

  const search = async (event) => {
    event.preventDefault();
    if (!Number.isFinite(Number(radius)) || Number(radius) < 0.1 || Number(radius) > 50) { setError("Le rayon doit être compris entre 0,1 et 50 km."); return; }
    setSaving(true); setError(""); setMessage("");
    try { setNearby(await fetchNearby(radius)); }
    catch { setNearby(null); setError("Recherche impossible : vérifiez votre position enregistrée, votre disponibilité et vos missions actives."); }
    finally { setSaving(false); }
  };

  const take = async (id) => {
    setSaving(true); setError(""); setMessage("");
    try { await takeIntervention(id, radius); setNearby(null); await loadMissions(); setMessage("Intervention prise en charge."); }
    catch (requestError) { setError(requestError.status === 409 ? "Cette intervention n'est plus disponible ou se trouve hors du rayon." : "Impossible de prendre cette intervention."); }
    finally { setSaving(false); }
  };

  const changeStatus = async (id, status) => {
    setSaving(true); setError(""); setMessage("");
    try { await updateInterventionStatus(id, status); await loadMissions(); if (missionDetail?._id === id) await showMission(id); setMessage("Mission mise à jour."); }
    catch { setError("Impossible de modifier cette mission. Actualisez la page."); }
    finally { setSaving(false); }
  };

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              GeoAssist
            </p>
            <h1 className="text-lg font-bold text-slate-900">Espace Technicien</h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-medium text-slate-900">{user?.nom}</p>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Se déconnecter
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl p-4 sm:p-6">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            Rôle : {user?.role}
          </span>
          <h2 className="mt-3 text-xl font-semibold text-slate-900">
            Bienvenue, {user?.nom}
          </h2>
          <p className="mt-2 text-sm text-slate-600">Sélectionnez votre position sur la carte ou utilisez le GPS.</p>
          <button type="button" onClick={locate} className="mt-4 rounded border px-3 py-2">Utiliser ma position GPS</button>
          <MapContainer center={position ? [position[1], position[0]] : [33.5731, -7.5898]} zoom={11} className="mt-4 h-72 w-full" aria-label="Carte de position technicien">
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="OpenStreetMap contributors" />
            <SelectPosition position={position} onSelect={setPosition} />
            {nearby?.map((item) => <CircleMarker key={item._id} center={[item.site.localisation.coordinates[1], item.site.localisation.coordinates[0]]} radius={7} pathOptions={{ color: "red" }}><Popup>{item.titre} — {item.distance.toFixed(2)} km</Popup></CircleMarker>)}
          </MapContainer>
          <p>{position ? `Latitude : ${position[1].toFixed(5)}, longitude : ${position[0].toFixed(5)}` : "Aucune position sélectionnée."}</p>
          <button type="button" onClick={savePosition} disabled={saving} className="mt-3 rounded bg-blue-600 px-3 py-2 text-white">Enregistrer la position</button>
          <label className="mt-4 block"><input type="checkbox" checked={available} onChange={changeAvailability} disabled={saving} /> Disponible</label>
          {message && <p role="status">{message}</p>}
          {error && <p role="alert">{error}</p>}
          <form onSubmit={search} className="mt-6 space-y-3">
            <label htmlFor="radius">Rayon en kilomètres</label>{" "}
            <input id="radius" type="number" min="0.1" max="50" step="0.1" value={radius} onChange={(event) => setRadius(event.target.value)} className="rounded border px-2 py-1" />{" "}
            <button type="submit" disabled={saving} className="rounded bg-blue-600 px-3 py-2 text-white">Rechercher</button>
          </form>
          {nearby && (nearby.length === 0 ? <p>Aucune intervention proche.</p> : <ul className="mt-3 space-y-2">{nearby.map((item) => <li key={item._id}>{item.titre} — {item.site.nom} — {item.secteur.libelle} — {item.distance.toFixed(2)} km <button type="button" disabled={saving} onClick={() => take(item._id)} className="rounded border px-2 py-1">Prendre en charge</button></li>)}</ul>)}
          <section className="mt-6"><h3 className="text-lg font-semibold">Mes missions</h3>
            {missions.length === 0 ? <p>Aucune mission.</p> : <ul className="space-y-2">{missions.map((mission) => <li key={mission._id}><button type="button" onClick={() => showMission(mission._id)} className="text-blue-700 underline">{mission.titre}</button> — {mission.statut} {mission.statut === "affectee" && <button type="button" disabled={saving} onClick={() => changeStatus(mission._id, "en_cours")} className="rounded border px-2 py-1">Démarrer</button>} {mission.statut === "en_cours" && <button type="button" disabled={saving} onClick={() => changeStatus(mission._id, "terminee")} className="rounded border px-2 py-1">Terminer</button>}</li>)}</ul>}
            {missionDetail && <div className="mt-4 border-t pt-4"><h4 className="font-semibold">{missionDetail.titre}</h4><p>{missionDetail.description}</p><InterventionHistory entries={missionDetail.historiqueStatuts} /><InterventionNotes intervention={missionDetail} onUpdated={() => showMission(missionDetail._id)} /></div>}
          </section>
        </section>
      </main>
    </div>
  );
}

export default TechnicianDashboardPage;
