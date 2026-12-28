import { useState } from "react";
import { getApiErrorMessage } from "../../api.js";

function AdminSetup({ api }) {
  const [form, setForm] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    setupKey: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const update = (event) =>
    setForm({ ...form, [event.target.name]: event.target.value });
  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    if (form.password !== form.confirmPassword)
      return setError("Passwords do not match.");
    setLoading(true);
    try {
      await api.post(
        "/api/admin/setup",
        { email: form.email, password: form.password },
        { headers: { "x-admin-setup-key": form.setupKey } },
      );
      setMessage("Admin account created. You can now log in.");
      setForm({ email: "", password: "", confirmPassword: "", setupKey: "" });
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Unable to complete setup."));
    } finally {
      setLoading(false);
    }
  };
  return (
    <main className="admin-page">
      <section className="admin-login">
        <h1>Admin Setup</h1>
        <p>
          Create the first administrator account. This page requires the server
          setup key.
        </p>
        <form onSubmit={submit}>
          <label htmlFor="setup-email">Admin email</label>
          <input
            id="setup-email"
            name="email"
            type="email"
            value={form.email}
            onChange={update}
            required
          />
          <label htmlFor="setup-key">One-time setup key</label>
          <input
            id="setup-key"
            name="setupKey"
            type="password"
            value={form.setupKey}
            onChange={update}
            required
          />
          <label htmlFor="setup-password">Password</label>
          <div className="password-field">
            <input
              id="setup-password"
              name="password"
              type={showPassword ? "text" : "password"}
              value={form.password}
              onChange={update}
              minLength="12"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          <label htmlFor="setup-confirm">Confirm password</label>
          <input
            id="setup-confirm"
            name="confirmPassword"
            type={showPassword ? "text" : "password"}
            value={form.confirmPassword}
            onChange={update}
            minLength="12"
            required
          />
          {error && (
            <p className="admin-error" role="alert">
              {error}
            </p>
          )}
          {message && (
            <p className="admin-success" role="status">
              {message}
            </p>
          )}
          <button className="submit-button" type="submit" disabled={loading}>
            {loading ? "Creating…" : "Create admin"}
          </button>
        </form>
      </section>
    </main>
  );
}
export default AdminSetup;
