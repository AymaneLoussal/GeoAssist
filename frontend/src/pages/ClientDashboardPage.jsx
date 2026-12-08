import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

function ClientDashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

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
            <h1 className="text-lg font-bold text-slate-900">Espace Client</h1>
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
          <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            Rôle : {user?.role}
          </span>
          <h2 className="mt-3 text-xl font-semibold text-slate-900">
            Bienvenue, {user?.nom}
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Votre session client est active. La gestion de vos sites, signalements et indicateurs sera disponible dans les prochaines étapes.
          </p>
        </section>
      </main>
    </div>
  );
}

export default ClientDashboardPage;
