import { useEffect, useState } from "react";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";
import AdminDashboard from "./admin-dasbord.jsx";
import "./Admin.css";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "/api").replace(
  /\/$/,
  "",
);
const api = axios.create({ baseURL: API_BASE_URL, withCredentials: true });

function Admin() {
  const location = useLocation();
  const navigate = useNavigate();
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api
      .get("/admin/session")
      .then(({ data }) => {
        setAuthenticated(Boolean(data.authenticated));
        if (data.authenticated && location.pathname === "/admin") {
          navigate("/admin/dashboard", { replace: true });
        }
      })
      .catch(() => {
        setAuthenticated(false);
        if (location.pathname === "/admin/dashboard") navigate("/admin", { replace: true });
      })
      .finally(() => setLoading(false));
  }, [location.pathname, navigate]);
  const login = async (event) => {
    event.preventDefault();
    setError("");
    try {
      await api.post("/admin/login", { password });
      setAuthenticated(true);
      setPassword("");
      navigate("/admin/dashboard", { replace: true });
    } catch {
      setError("invalid password");
    }
  };
  const logout = async () => {
    await api.post("/admin/logout");
    setAuthenticated(false);
    navigate("/admin", { replace: true });
  };
  if (loading)
    return (
      <main className="admin-page">
        <p>Loading admin access…</p>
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
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
            {error && (
              <p className="admin-error" role="alert">
                {error}
              </p>
            )}
            <button className="submit-button" type="submit">
              Login
            </button>
          </form>
        </section>
      </main>
    );
  return <AdminDashboard api={api} onLogout={logout} />;
}
export default Admin;
