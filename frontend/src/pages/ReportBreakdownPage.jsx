import { useEffect, useState } from "react";
import { fetchSites } from "../services/siteService.js";
import { reportBreakdown } from "../services/interventionService.js";

function ReportBreakdownPage() {
  const [sites, setSites] = useState([]);
  const [siteId, setSiteId] = useState("");
  const [titre, setTitre] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    const loadSites = async () => {
      try {
        const results = await fetchSites();
        if (active) setSites(results.filter((site) => site.secteur?.actif === true));
      } catch {
        if (active) setError("Impossible de charger vos sites. Veuillez réessayer.");
      } finally {
        if (active) setLoading(false);
      }
    };
    loadSites();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess(false);
    if (!siteId || titre.trim().length < 3 || description.trim().length < 5) {
      setError("Choisissez un site et renseignez un titre et une description valides.");
      return;
    }
    setSubmitting(true);
    try {
      await reportBreakdown({ site: siteId, titre: titre.trim(), description: description.trim() });
      setSiteId("");
      setTitre("");
      setDescription("");
      setSuccess(true);
    } catch {
      setError("Impossible d'envoyer le signalement. Vérifiez votre site et réessayez.");
    } finally {
      setSubmitting(false);
    }
  };

  const selectedSite = sites.find((site) => site._id === siteId);
  const inputClass =
    "mt-1 block w-full rounded-lg border border-transparent bg-[#f4f7fa] px-3 py-2.5 text-sm text-slate-900 focus:border-blue-600";
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-2xl font-bold text-slate-900">Signaler une panne</h2>
      <p className="mt-1 text-sm text-slate-600">
        Décrivez le problème rencontré sur l'un de vos sites.
      </p>
      {loading && (
        <p role="status" className="mt-4 text-sm text-slate-600">
          Chargement de vos sites...
        </p>
      )}
      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
          Votre signalement a été envoyé.
        </p>
      )}
      {!loading && sites.length === 0 && (
        <p className="mt-4 text-sm text-slate-600">
          Aucun site dans un secteur actif n'est disponible.
        </p>
      )}
      {!loading && sites.length > 0 && (
        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label htmlFor="report-site" className="block text-sm font-medium text-slate-700">
              Site
            </label>
            <select
              id="report-site"
              className={inputClass}
              value={siteId}
              onChange={(event) => setSiteId(event.target.value)}
              required
            >
              <option value="">Choisir un site</option>
              {sites.map((site) => (
                <option key={site._id} value={site._id}>
                  {site.nom}
                </option>
              ))}
            </select>
          </div>
          {selectedSite && (
            <p className="text-sm text-slate-600">
              {selectedSite.adresse} — {selectedSite.secteur.libelle}
            </p>
          )}
          <label className="block text-sm font-medium text-slate-700">
            Titre
            <input
              className={inputClass}
              value={titre}
              onChange={(event) => setTitre(event.target.value)}
              maxLength={150}
              required
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Description
            <textarea
              className={inputClass}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={2000}
              rows={5}
              required
            />
          </label>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? "Envoi..." : "Envoyer le signalement"}
          </button>
        </form>
      )}
    </section>
  );
}

export default ReportBreakdownPage;
