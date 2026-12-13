import { useEffect, useState } from "react";
import { fetchActiveSecteurs } from "../services/secteurService.js";
import { fetchSites } from "../services/siteService.js";
import CreateSiteForm from "../components/CreateSiteForm.jsx";

function ClientSitesPage() {
  const [secteurs, setSecteurs] = useState([]);
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editingSite, setEditingSite] = useState(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [secteurResults, siteResults] = await Promise.all([
          fetchActiveSecteurs(),
          fetchSites(),
        ]);
        if (active) {
          setSecteurs(secteurResults);
          setSites(siteResults);
        }
      } catch {
        if (active)
          setError("Impossible de charger les sites et les secteurs. Veuillez réessayer.");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Mes sites</h2>
        <p className="mt-1 text-sm text-slate-600">
          Retrouvez vos sites et les secteurs disponibles.
        </p>
      </div>
      {loading && (
        <p role="status" className="text-sm text-slate-600">
          Chargement des sites et des secteurs...
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      {!loading && !error && (
        <>
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <div className="lg:order-2">
              <CreateSiteForm
                key={editingSite?._id || "new"}
                site={editingSite}
                secteurs={secteurs}
                onCancel={() => setEditingSite(null)}
                onCreated={async () => {
                  const updatedSites = await fetchSites();
                  setSites(updatedSites);
                  setSuccess(editingSite ? "Site modifié avec succès." : "Site créé avec succès.");
                  setEditingSite(null);
                }}
              />
            </div>
            <div className="space-y-6 lg:order-1">
              {success && (
                <p role="status" className="rounded-lg bg-green-50 p-4 text-sm text-green-700">
                  {success}
                </p>
              )}
              <section
                aria-labelledby="sites-title"
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
              >
                <h3 id="sites-title" className="text-lg font-semibold text-slate-900">
                  Vos sites
                </h3>
                {sites.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-600">Vous n'avez pas encore de site.</p>
                ) : (
                  <ul className="mt-4 grid gap-3">
                    {sites.map((site) => (
                      <li key={site._id} className="rounded-lg bg-[#f4f7fa] p-4">
                        <h4 className="font-semibold text-slate-900">{site.nom}</h4>
                        <p className="mt-1 text-sm text-slate-600">{site.adresse}</p>
                        <p className="mt-3 text-sm text-slate-700">
                          Secteur : {site.secteur?.libelle || "Non disponible"}
                          {site.secteur?.actif === false && (
                            <span className="ml-2 text-slate-500">(inactif)</span>
                          )}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSite(site);
                            setSuccess("");
                          }}
                          className="mt-3 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                        >
                          Modifier
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
          <section
            aria-labelledby="secteurs-title"
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <h3 id="secteurs-title" className="text-lg font-semibold text-slate-900">
              Secteurs actifs
            </h3>
            {secteurs.length === 0 ? (
              <p className="mt-4 text-sm text-slate-600">Aucun secteur actif disponible.</p>
            ) : (
              <ul className="mt-4 flex flex-wrap gap-2">
                {secteurs.map((secteur) => (
                  <li
                    key={secteur._id}
                    className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700"
                  >
                    {secteur.libelle}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default ClientSitesPage;
