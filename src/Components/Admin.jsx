import { useEffect, useState } from "react";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";
import AdminDashboard from "./admin-dasbord.jsx";
import ChangePassword from "./ChangePassword.jsx";
import AdminSetup from "./AdminSetup.jsx";
import "./Admin.css";

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/$/, "");
export const api = axios.create({ baseURL: API_BASE_URL, withCredentials: true });

function Admin() {
  const location = useLocation(); const navigate = useNavigate();
  const [authenticated, setAuthenticated] = useState(false); const [adminEmail, setAdminEmail] = useState("");
  const [password, setPassword] = useState(""); const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(""); const [loading, setLoading] = useState(true);

  useEffect(() => { api.get("/admin/session").then(({ data }) => { setAuthenticated(Boolean(data.authenticated)); setAdminEmail(data.admin?.email || ""); if (data.authenticated && location.pathname === "/admin") navigate("/admin/dashboard", { replace: true }); }).catch(() => setAuthenticated(false)).finally(() => setLoading(false)); }, [location.pathname, navigate]);
  const login = async (event) => { event.preventDefault(); setError(""); setLoading(true); try { await api.post("/admin/login", { password }); setAuthenticated(true); setPassword(""); navigate("/admin/dashboard", { replace: true }); } catch (requestError) { setError(requestError.response?.data?.error || "Unable to log in."); } finally { setLoading(false); } };
  const logout = async () => { await api.post("/admin/logout"); setAuthenticated(false); navigate("/admin", { replace: true }); };
  if (location.pathname === "/admin/setup") return <AdminSetup api={api} />;
  if (loading) return <main className="admin-page"><p>Loading admin access…</p></main>;
  if (!authenticated) return <main className="admin-page"><section className="admin-login" aria-labelledby="admin-title"><h1 id="admin-title">Admin Login</h1><p>Enter the administrator password to manage registrations.</p><form onSubmit={login}><label htmlFor="admin-password">Password</label><div className="password-field"><input id="admin-password" type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required /><button type="button" onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? "Hide" : "Show"}</button></div>{error && <p className="admin-error" role="alert">{error}</p>}<button className="submit-button" type="submit" disabled={loading}>{loading ? "Signing in…" : "Login"}</button></form></section></main>;
  return <><AdminDashboard api={api} onLogout={logout} /><ChangePassword api={api} email={adminEmail} onLogout={logout} /></>;
}
export default Admin;
