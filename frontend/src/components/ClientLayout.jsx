import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

function ClientLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const currentPage =
    {
      "/client": "Tableau de bord",
      "/client/sites": "Mes sites",
      "/client/signalement": "Signaler une panne",
      "/client/interventions": "Interventions",
    }[pathname] || "Espace client";
  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };
  const linkClass = ({ isActive }) =>
    `rounded-lg px-4 py-3 text-sm font-medium transition-colors ${isActive ? "bg-[#087f78] text-white" : "text-slate-100 hover:bg-white/10"}`;

  return (
    <div className="min-h-screen bg-[#f4f7fa] md:flex">
      <header className="bg-[#102b3f] text-white md:sticky md:top-0 md:flex md:h-screen md:w-60 md:shrink-0 md:flex-col">
        <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-5 md:h-full md:flex-col md:items-stretch md:justify-start md:px-4 md:py-8">
          <div>
            <p className="text-2xl font-semibold">GeoAssist</p>
            <h1 className="mt-1 text-xs uppercase text-slate-200">Espace Client</h1>
          </div>
          <div className="flex items-center gap-3 md:order-last md:mt-auto md:flex-col md:items-start">
            <div className="hidden text-right md:block md:text-left">
              <p className="text-sm font-medium">{user?.nom}</p>
              <p className="text-xs text-slate-300">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10"
            >
              Se déconnecter
            </button>
          </div>
          <nav
            aria-label="Navigation client"
            className="flex w-full flex-wrap gap-1 border-t border-white/10 pt-3 md:mt-10 md:flex-col md:border-0 md:pt-0"
          >
            <NavLink to="/client" end className={linkClass}>
              Accueil
            </NavLink>
            <NavLink to="/client/sites" className={linkClass}>
              Mes sites
            </NavLink>
            <NavLink to="/client/signalement" className={linkClass}>
              Signaler une panne
            </NavLink>
            <NavLink to="/client/interventions" className={linkClass}>
              Mes signalements
            </NavLink>
          </nav>
        </div>
      </header>
      <div className="min-w-0 flex-1">
        <div className="hidden h-[76px] items-center justify-between bg-white px-8 text-sm text-slate-500 md:flex">
          <span>GeoAssist / {currentPage}</span>
          <span className="font-semibold text-slate-800">{user?.nom}</span>
        </div>
        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

export default ClientLayout;
