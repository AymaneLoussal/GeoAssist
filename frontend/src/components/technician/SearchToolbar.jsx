import { MAX_RADIUS_KM, MIN_RADIUS_KM, primaryButtonClass } from "../../constants.js";

function SearchToolbar({
  available,
  radius,
  saving,
  onAvailabilityChange,
  onLocate,
  onRadiusChange,
  onSearch,
}) {
  return (
    <div className="flex flex-wrap items-end gap-4 rounded-xl bg-white p-5">
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input
          type="checkbox"
          checked={available}
          onChange={onAvailabilityChange}
          disabled={saving}
          className="h-4 w-4 accent-[#087f78]"
        />{" "}
        Disponible
      </label>
      <button type="button" onClick={onLocate} className={primaryButtonClass}>
        Utiliser ma position GPS
      </button>
      <a href="#carte-position" className={primaryButtonClass}>
        Choisir sur la carte
      </a>
      <form onSubmit={onSearch} className="flex flex-wrap items-end gap-3">
        <label htmlFor="radius" className="text-sm text-slate-600">
          Rayon en kilomètres{" "}
          <input
            id="radius"
            type="number"
            min={MIN_RADIUS_KM}
            max={MAX_RADIUS_KM}
            step="0.1"
            value={radius}
            onChange={(event) => onRadiusChange(event.target.value)}
            className="ml-2 w-20 rounded-lg bg-[#f4f7fa] px-3 py-2"
          />
        </label>
        <button type="submit" disabled={saving} className={primaryButtonClass}>
          Rechercher
        </button>
      </form>
    </div>
  );
}

export default SearchToolbar;
