import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import { AuthProvider, getHomePathByRole, useAuth } from "./context/AuthContext.jsx";
import ClientDashboardPage from "./pages/ClientDashboardPage.jsx";
import ClientSitesPage from "./pages/ClientSitesPage.jsx";
import ReportBreakdownPage from "./pages/ReportBreakdownPage.jsx";
import ClientInterventionsPage from "./pages/ClientInterventionsPage.jsx";
import ClientLayout from "./components/ClientLayout.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import TechnicianDashboardPage from "./pages/TechnicianDashboardPage.jsx";

function HomeRedirect() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div
          className="rounded-xl border border-slate-200 bg-white px-6 py-4 text-sm text-slate-600 shadow-sm"
          role="status"
          aria-live="polite"
        >
          Vérification de la session...
        </div>
      </main>
    );
  }

  return <Navigate to={user ? getHomePathByRole(user.role) : "/login"} replace />;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/client"
            element={
              <ProtectedRoute allowedRoles={["client"]}>
                <ClientLayout>
                  <ClientDashboardPage />
                </ClientLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/client/sites"
            element={
              <ProtectedRoute allowedRoles={["client"]}>
                <ClientLayout>
                  <ClientSitesPage />
                </ClientLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/client/signalement"
            element={
              <ProtectedRoute allowedRoles={["client"]}>
                <ClientLayout>
                  <ReportBreakdownPage />
                </ClientLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/client/interventions"
            element={
              <ProtectedRoute allowedRoles={["client"]}>
                <ClientLayout>
                  <ClientInterventionsPage />
                </ClientLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/technicien"
            element={
              <ProtectedRoute allowedRoles={["technicien"]}>
                <TechnicianDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
