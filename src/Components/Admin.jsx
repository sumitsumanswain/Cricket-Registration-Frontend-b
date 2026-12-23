import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AdminDashboard from "./admin-dasbord.jsx";
import ChangePassword from "./ChangePassword.jsx";
import AdminSetup from "./AdminSetup.jsx";
import { api, getApiErrorMessage } from "../api.js";
import "./Admin.css";

function Admin() {
  const location = useLocation();
  const navigate = useNavigate();
  const initialPath = useRef(location.pathname);
  const sessionCheckStarted = useRef(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (sessionCheckStarted.current) return;
    sessionCheckStarted.current = true;
    const startedAt = performance.now();
    console.info(
      `[Admin] route ${initialPath.current} mounted; checking session.`,
    );
    api
      .get("/api/admin/session")
      .then(({ data }) => {
        setAuthenticated(Boolean(data.authenticated));
        setAdminEmail(data.admin?.email || "");
        if (data.authenticated && initialPath.current === "/admin")
          navigate("/admin/dashboard", { replace: true });
      })
      .catch(() => setAuthenticated(false))
      .finally(() => {
        console.info(
          `[Admin] session check finished in ${Math.round(performance.now() - startedAt)}ms.`,
        );
        setLoading(false);
      });
  }, [navigate]);
  const login = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/api/admin/login", { password });
      setAuthenticated(true);
      setPassword("");
      navigate("/admin/dashboard", { replace: true });
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Unable to log in."));
    } finally {
      setLoading(false);
    }
  };
  const logout = async () => {
    await api.post("/api/admin/logout");
    setAuthenticated(false);
    navigate("/admin", { replace: true });
  };
  if (location.pathname === "/admin/setup") return <AdminSetup api={api} />;
  if (loading)
    return (
      <main className="admin-page admin-loading" role="status" aria-live="polite">
        <span className="admin-loading-spinner" aria-hidden="true" />
        <p>Loading access…</p>
      </main>
    );
  if (!authenticated)
    return (
      <main className="admin-page">
        <section className="admin-login" aria-labelledby="admin-title">
          <h1 id="admin-title">Admin Login</h1>
          <p>Enter the administrator password to manage registrations.</p>
          <form onSubmit={login}>
            <label htmlFor="admin-password">Password</label>
            <div className="password-field">
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                title={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="M3 3l18 18M10.6 10.7a2 2 0 002.7 2.7M9.9 4.2A11.2 11.2 0 0112 4c5.5 0 9.2 4.7 10 6.5a8.8 8.8 0 01-2.1 3M6.6 6.6A10.9 10.9 0 002 10.5C2.8 12.3 6.5 17 12 17c1.2 0 2.3-.2 3.3-.6" />
                    <path d="M14.1 17.8A9.8 9.8 0 0112 18c-5.5 0-9.2-4.7-10-6.5A8.7 8.7 0 014 8" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
            {error && (
              <p className="admin-error" role="alert">
                {error}
              </p>
            )}
            <button className="submit-button" type="submit" disabled={loading}>
              {loading ? "Signing in…" : "Login"}
            </button>
          </form>
        </section>
      </main>
    );
  return (
    <>
      <AdminDashboard api={api} onLogout={logout} />
      <ChangePassword api={api} email={adminEmail} onLogout={logout} />
    </>
  );
}
export default Admin;
