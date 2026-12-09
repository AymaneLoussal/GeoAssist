import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

function ClientDashboardPage() {
  const { user } = useAuth();
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">Rôle : {user?.role}</span>
      <h2 className="mt-3 text-xl font-semibold text-slate-900">Bienvenue, {user?.nom}</h2>
      <p className="mt-2 text-sm text-slate-600">Consultez vos sites et les secteurs actifs.</p>
      <Link to="/client/sites" className="mt-5 inline-block rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">Voir mes sites</Link>
    </section>
  );
}

export default ClientDashboardPage;
