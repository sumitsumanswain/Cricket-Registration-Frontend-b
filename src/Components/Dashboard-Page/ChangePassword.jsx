import { useState } from "react";
import { getApiErrorMessage } from "../../api.js";

function ChangePassword({ api, email, onLogout }) {
  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const update = (event) =>
    setForm({ ...form, [event.target.name]: event.target.value });
  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    if (form.newPassword !== form.confirmPassword)
      return setError("New passwords do not match.");
    setLoading(true);
    try {
      await api.post("/api/admin/change-password", form);
      setMessage("Password changed. Please log in again.");
      setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setTimeout(onLogout, 700);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Unable to change password."));
    } finally {
      setLoading(false);
    }
  };
  return (
    <section className="admin-login admin-password-card">
      <h2>Security</h2>
      <p>Signed in as {email}</p>
      <form onSubmit={submit}>
        <label htmlFor="current-password">Current password</label>
        <input
          id="current-password"
          name="currentPassword"
          type="password"
          value={form.currentPassword}
          onChange={update}
          required
        />
        <label htmlFor="new-password">New password</label>
        <input
          id="new-password"
          name="newPassword"
          type="password"
          value={form.newPassword}
          onChange={update}
          minLength="12"
          required
        />
        <label htmlFor="confirm-password">Confirm new password</label>
        <input
          id="confirm-password"
          name="confirmPassword"
          type="password"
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
          {loading ? "Updating…" : "Change password"}
        </button>
      </form>
    </section>
  );
}
export default ChangePassword;
