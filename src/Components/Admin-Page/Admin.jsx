import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AdminDashboard from "../Dashboard-Page/admin-dasbord.jsx";
import AdminSetup from "./AdminSetup.jsx";
import { api, getApiErrorMessage } from "../../api.js";
import "./Admin.css";

function Admin() {
  const location = useLocation();
  const navigate = useNavigate();
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const authenticatedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (!authenticatedRef.current) return;
      api.post("/api/admin/logout").catch(() => {});
    };
  }, []);

  const login = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/api/admin/login", { password });
      setPassword("");
      setUnlocking(true);
      window.setTimeout(() => {
        authenticatedRef.current = true;
        setAuthenticated(true);
        setUnlocking(false);
        navigate("/admin/dashboard", { replace: true });
      }, 420);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Unable to log in."));
    } finally {
      setLoading(false);
    }
  };
  const logout = async () => {
    try {
      await api.post("/api/admin/logout");
    } finally {
      authenticatedRef.current = false;
      setAuthenticated(false);
      setPassword("");
      setError("");
      navigate("/admin", { replace: true });
    }
  };
  const handleSessionExpired = useCallback(() => {
    authenticatedRef.current = false;
    setAuthenticated(false);
    setError("Your admin session expired. Unlock the dashboard again.");
  }, []);
  if (location.pathname === "/admin/setup") return <AdminSetup api={api} />;
  if (!authenticated)
    return (
      <main className={`admin-page admin-lock-page${unlocking ? " is-unlocking" : ""}`}>
        <section className="admin-lock" aria-labelledby="admin-title">
          <div className="admin-lock-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" focusable="false">
              <rect x="4" y="10" width="16" height="11" rx="2" />
              <path d="M8 10V7a4 4 0 018 0v3" />
              <circle cx="12" cy="16" r="1" />
              <path d="M12 17v2" />
            </svg>
          </div>
          <h1 id="admin-title">ADMIN DASHBOARD LOCKED</h1>
          <p>Authentication is required to view and manage player registrations.</p>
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
            <button className="submit-button" type="submit" disabled={loading || unlocking}>
              {unlocking ? "Unlocking…" : loading ? "Verifying…" : "UNLOCK DASHBOARD"}
            </button>
          </form>
        </section>
      </main>
    );
  return (
    <AdminDashboard api={api} onLogout={logout} onSessionExpired={handleSessionExpired} />
  );
}
export default Admin;
