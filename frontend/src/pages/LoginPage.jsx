import { useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { getHomePathByRole, useAuth } from "../context/AuthContext.jsx";

function LoginPage() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const emailInputRef = useRef(null);
  const passwordInputRef = useRef(null);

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

  if (user) {
    return <Navigate to={getHomePathByRole(user.role)} replace />;
  }

  const validateForm = () => {
    const errors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = "Veuillez saisir votre adresse e-mail.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = "Veuillez saisir une adresse e-mail valide.";
    }

    if (!password) {
      errors.password = "Veuillez saisir votre mot de passe.";
    }

    return errors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError("");

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      if (errors.email) {
        emailInputRef.current?.focus();
      } else if (errors.password) {
        passwordInputRef.current?.focus();
      }
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const authenticatedUser = await login(email.trim(), password);
      navigate(getHomePathByRole(authenticatedUser.role), { replace: true });
    } catch (error) {
      setSubmitError(error.message || "Identifiants invalides");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f4f7fa] lg:grid lg:grid-cols-2">
      <aside className="flex flex-col bg-[#102b3f] px-6 py-8 text-white sm:px-10 lg:min-h-screen lg:px-14 lg:py-14">
        <p className="text-2xl font-semibold lg:text-3xl">GeoAssist</p>
        <div className="py-12 lg:my-auto lg:py-0">
          <p className="text-4xl font-semibold leading-tight sm:text-5xl">
            La maintenance,
            <br />
            au bon endroit.
          </p>
          <p className="mt-6 text-lg sm:text-2xl">Localisez. Intervenez. Suivez.</p>
        </div>
        <p className="text-sm">Plateforme de maintenance de proximité</p>
      </aside>
      <div className="flex items-center justify-center px-4 py-10 sm:px-8">
        <section className="w-full max-w-[530px] rounded-xl bg-white p-6 sm:p-12 lg:min-h-[540px]">
          <header className="mb-6">
            <h1 className="text-3xl font-semibold text-[#172536] sm:text-[34px]">Bienvenue</h1>
            <p className="mt-1 text-sm text-slate-600">Connectez-vous à votre espace sécurisé.</p>
          </header>

          {submitError && (
            <div
              role="alert"
              aria-live="assertive"
              className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {submitError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-800">
                Adresse e-mail
              </label>
              <input
                ref={emailInputRef}
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                autoCorrect="off"
                autoCapitalize="none"
                enterKeyHint="next"
                required
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: "" }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "email-error" : undefined}
                placeholder="nom@entreprise.ma"
                className="mt-1.5 block w-full min-h-12 rounded-lg border border-transparent bg-[#f4f7fa] px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#087f78] focus:outline-2 focus:outline-[#087f78]"
              />
              {fieldErrors.email && (
                <p id="email-error" className="mt-1.5 text-sm text-red-600">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-800">
                Mot de passe
              </label>
              <div className="relative mt-1.5">
                <input
                  ref={passwordInputRef}
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  enterKeyHint="done"
                  required
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: "" }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? "password-error" : undefined}
                  placeholder="Votre mot de passe"
                  className="block w-full min-h-12 rounded-lg border border-transparent bg-[#f4f7fa] py-2.5 pl-3.5 pr-20 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#087f78] focus:outline-2 focus:outline-[#087f78]"
                />
                <button
                  type="button"
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-2 my-auto h-9 rounded-md px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                >
                  {showPassword ? "Masquer" : "Afficher"}
                </button>
              </div>
              {fieldErrors.password && (
                <p id="password-error" className="mt-1.5 text-sm text-red-600">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="min-h-12 w-full rounded-lg bg-[#087f78] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#066a64] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087f78] disabled:cursor-not-allowed disabled:opacity-50 sm:w-[180px]"
            >
              {submitting ? "Connexion..." : "Se connecter"}
            </button>
          </form>
          <p className="mt-8 text-xs text-slate-500">Accès réservé aux comptes existants.</p>
        </section>
      </div>
    </main>
  );
}

export default LoginPage;
