import { useEffect } from "react";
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

// GeoJSON stores [longitude, latitude], Leaflet expects [latitude, longitude]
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

function TechnicianMap({
  position,
  hasValidPosition,
  radiusInKilometers,
  isRadiusValid,
  nearby,
  saving,
  onSelectPosition,
  onSavePosition,
}) {
  return (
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
        {hasValidPosition && isRadiusValid && (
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
            center={[item.site.localisation.coordinates[1], item.site.localisation.coordinates[0]]}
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
        <SelectPosition position={hasValidPosition ? position : null} onSelect={onSelectPosition} />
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
          <span aria-hidden="true" className="w-6 border-t-2 border-dashed border-[#087f78]" />
          Zone de recherche : {isRadiusValid ? `${radiusInKilometers} km` : "rayon invalide"}
        </span>
      </div>
      <p className="mt-2 text-sm text-slate-500">
        {hasValidPosition
          ? `Latitude : ${position[1].toFixed(5)}, longitude : ${position[0].toFixed(5)}`
          : "Aucune position valide. Utilisez le GPS ou sélectionnez un point sur la carte pour visualiser votre zone de recherche."}
      </p>
      <button
        type="button"
        onClick={onSavePosition}
        disabled={saving}
        className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
      >
        Enregistrer la position
      </button>
    </div>
  );
}

export default TechnicianMap;
