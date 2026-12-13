import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useEffect, useState } from "react";
import { updateAvailability, updatePosition } from "../services/technicienService.js";
import {
  fetchIntervention,
  fetchInterventions,
  fetchNearby,
  takeIntervention,
  updateInterventionStatus,
} from "../services/interventionService.js";
import { MAX_RADIUS_KM, MIN_RADIUS_KM } from "../constants.js";
import SearchToolbar from "../components/technician/SearchToolbar.jsx";
import TechnicianMap from "../components/technician/TechnicianMap.jsx";
import NearbyList from "../components/technician/NearbyList.jsx";
import MissionList from "../components/technician/MissionList.jsx";
import MissionDetail from "../components/technician/MissionDetail.jsx";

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
  const isRadiusValid =
    Number.isFinite(radiusInKilometers) &&
    radiusInKilometers >= MIN_RADIUS_KM &&
    radiusInKilometers <= MAX_RADIUS_KM;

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
    if (!isRadiusValid) {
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
            <SearchToolbar
              available={available}
              radius={radius}
              saving={saving}
              onAvailabilityChange={changeAvailability}
              onLocate={locate}
              onRadiusChange={setRadius}
              onSearch={search}
            />
            <div className="grid items-start gap-5 lg:grid-cols-[3fr_2fr]">
              <TechnicianMap
                position={position}
                hasValidPosition={hasValidPosition}
                radiusInKilometers={radiusInKilometers}
                isRadiusValid={isRadiusValid}
                nearby={nearby}
                saving={saving}
                onSelectPosition={setPosition}
                onSavePosition={savePosition}
              />
              <NearbyList nearby={nearby} saving={saving} onTake={take} />
            </div>
          </section>
          <section id="missions" className={section === "missions" ? "scroll-mt-4" : "hidden"}>
            <h3 className="text-2xl font-semibold">Mes missions</h3>
            <p className="mt-2 text-sm text-slate-500">
              Consultez vos missions et effectuez les transitions autorisées.
            </p>
            <MissionList
              missions={missions}
              saving={saving}
              onShow={showMission}
              onChangeStatus={changeStatus}
            />
            {missionDetail && (
              <MissionDetail
                mission={missionDetail}
                onUpdated={() => showMission(missionDetail._id)}
              />
            )}
          </section>
        </main>
      </div>
    </div>
  );
}

export default TechnicianDashboardPage;
