import { useEffect, useState } from "react";
import { getHealthStatus } from "./api/client.js";

function App() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const checkBackend = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getHealthStatus();
      setHealth(data);
    } catch (err) {
      setHealth(null);
      setError(err.message || "Impossible de joindre le backend");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkBackend();
  }, []);

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <section className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <header className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            GeoAssist
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Interventions techniques de proximité
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Environnement MERN initialisé (Express, MongoDB, React, Vite, Tailwind CSS).
          </p>
        </header>

        <div
          className="rounded-lg border border-slate-200 bg-slate-50 p-4"
          role="status"
          aria-live="polite"
        >
          <h2 className="text-sm font-semibold text-slate-800">
            État de la connexion API
          </h2>

          {loading && (
            <p className="mt-2 text-sm text-slate-600">
              Vérification du serveur en cours...
            </p>
          )}

          {!loading && error && (
            <p className="mt-2 text-sm text-red-600">
              Erreur : {error}
            </p>
          )}

          {!loading && !error && health && (
            <dl className="mt-2 space-y-1 text-sm text-slate-700">
              <div className="flex justify-between">
                <dt className="text-slate-500">API</dt>
                <dd className="font-medium text-emerald-700">{health.status}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Message</dt>
                <dd className="font-medium">{health.message}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Base de données</dt>
                <dd className="font-medium">{health.database}</dd>
              </div>
            </dl>
          )}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={checkBackend}
            disabled={loading}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            Tester la connexion
          </button>
        </div>
      </section>
    </main>
  );
}

export default App;
