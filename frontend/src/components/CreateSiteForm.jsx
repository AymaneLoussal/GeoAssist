import { useState } from "react";
import { MapContainer, TileLayer, CircleMarker, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { createSite, updateSite } from "../services/siteService.js";

function MapSelection({ position, onSelect, disabled }) {
  useMapEvents({
    click: (event) => {
      if (!disabled) onSelect(event.latlng);
    },
  });
  return position ? <CircleMarker center={position} radius={8} /> : null;
}

function CreateSiteForm({ secteurs, onCreated, site, onCancel }) {
  const [nom, setNom] = useState(site?.nom || "");
  const [adresse, setAdresse] = useState(site?.adresse || "");
  const [secteur, setSecteur] = useState(site?.secteur?._id || "");
  const [position, setPosition] = useState(
    site ? { lat: site.localisation.coordinates[1], lng: site.localisation.coordinates[0] } : null,
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (nom.trim().length < 2 || adresse.trim().length < 5 || !secteur || !position) {
      setError("Renseignez un nom, une adresse, un secteur et une position sur la carte.");
      return;
    }
    setSubmitting(true);
    try {
      const data = { nom: nom.trim(), adresse: adresse.trim() };
      if (!site || (!site.hasInterventions && secteur !== site.secteur?._id))
        data.secteur = secteur;
      if (
        !site ||
        (!site.hasInterventions &&
          (position.lng !== site.localisation.coordinates[0] ||
            position.lat !== site.localisation.coordinates[1]))
      ) {
        data.localisation = { type: "Point", coordinates: [position.lng, position.lat] };
      }
      if (site) await updateSite(site._id, data);
      else await createSite(data);
      setNom("");
      setAdresse("");
      setSecteur("");
      setPosition(null);
      try {
        await onCreated();
      } catch {
        setError("Site enregistré, mais la liste n'a pas pu être actualisée. Rechargez la page.");
      }
    } catch (requestError) {
      setError(
        requestError.status === 409
          ? "Le secteur et la position sont désormais figés. Rechargez la page."
          : requestError.message || "Impossible d'enregistrer le site.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "mt-1 block w-full rounded-lg border border-transparent bg-[#f4f7fa] px-3 py-2.5 text-sm text-slate-900 focus:border-blue-600";
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h3 className="text-lg font-semibold text-slate-900">
        {site ? "Modifier le site" : "Créer un site"}
      </h3>
      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <label className="block text-sm font-medium text-slate-700">
          Nom
          <input
            className={inputClass}
            value={nom}
            onChange={(event) => setNom(event.target.value)}
            maxLength={120}
            required
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Adresse
          <input
            className={inputClass}
            value={adresse}
            onChange={(event) => setAdresse(event.target.value)}
            maxLength={255}
            required
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Secteur
          <select
            className={inputClass}
            value={secteur}
            onChange={(event) => setSecteur(event.target.value)}
            disabled={site?.hasInterventions}
            required
          >
            <option value="">Choisir un secteur</option>
            {site?.secteur && !site.secteur.actif && (
              <option value={site.secteur._id}>{site.secteur.libelle} (inactif)</option>
            )}
            {secteurs.map((item) => (
              <option key={item._id} value={item._id}>
                {item.libelle}
              </option>
            ))}
          </select>
        </label>
        <div>
          <p className="mb-2 text-sm font-medium text-slate-700">
            {site?.hasInterventions
              ? "Position figée après signalement"
              : "Sélectionnez une position sur la carte"}
          </p>
          <MapContainer
            center={position ? [position.lat, position.lng] : [33.5731, -7.5898]}
            zoom={11}
            scrollWheelZoom={false}
            className="h-72 w-full rounded-lg"
            aria-label="Carte de sélection de position"
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            />
            <MapSelection
              position={position}
              onSelect={setPosition}
              disabled={site?.hasInterventions}
            />
          </MapContainer>
          <p className="mt-2 text-sm text-slate-600">
            {position
              ? `Latitude : ${position.lat.toFixed(5)}, longitude : ${position.lng.toFixed(5)}`
              : "Aucune position sélectionnée."}
          </p>
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {submitting ? "Enregistrement..." : site ? "Enregistrer" : "Créer le site"}
        </button>
        {site && (
          <button
            type="button"
            onClick={onCancel}
            className="ml-3 rounded-lg border border-slate-300 px-4 py-2.5 text-sm"
          >
            Annuler
          </button>
        )}
      </form>
    </section>
  );
}

export default CreateSiteForm;
