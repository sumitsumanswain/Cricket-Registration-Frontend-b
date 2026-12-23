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
                onClick={() => setShowPassword((visible) => !visible)}
              >
                {showPassword ? "Hide" : "Show"}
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
