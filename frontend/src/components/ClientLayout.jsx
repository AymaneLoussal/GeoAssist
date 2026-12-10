import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

function ClientLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };
  const linkClass = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-100"}`;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">GeoAssist</p>
            <h1 className="text-lg font-bold text-slate-900">Espace Client</h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium text-slate-900">{user?.nom}</p>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
            <button type="button" onClick={handleLogout} className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">Se déconnecter</button>
          </div>
          <nav aria-label="Navigation client" className="flex w-full flex-wrap gap-2 border-t border-slate-100 pt-3">
            <NavLink to="/client" end className={linkClass}>Accueil</NavLink>
            <NavLink to="/client/sites" className={linkClass}>Mes sites</NavLink>
            <NavLink to="/client/signalement" className={linkClass}>Signaler une panne</NavLink>
            <NavLink to="/client/interventions" className={linkClass}>Mes signalements</NavLink>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl p-4 sm:p-6">{children}</main>
    </div>
  );
}

export default ClientLayout;
