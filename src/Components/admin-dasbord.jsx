import { useCallback, useEffect, useState } from "react";
import { getApiErrorMessage } from "../api.js";
import "./admin-dashbord.css";

function AdminDashboard({ api, onLogout, onSessionExpired }) {
  const [records, setRecords] = useState([]);
  const [stats, setStats] = useState({ totalRegistrations: 0 });
  const [search, setSearch] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ pages: 1 });
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const formatRegistrationNumber = (number) => {
    const value = String(number ?? "").trim();
    if (!value) return "—";
    const match = /^REG-(\d+)$/i.exec(value) || /^(\d+)$/i.exec(value);
    if (!match) return "—";
    return `REG-${String(Number.parseInt(match[1], 10)).padStart(4, "0")}`;
  };
  const load = useCallback(async () => {
    const startedAt = performance.now();
    console.info(`[AdminDashboard] data load started for page=${page}, search=${JSON.stringify(search)}.`);
    setLoading(true);
    setError("");
    try {
      const [list, summary] = await Promise.all([
        api.get("/api/admin/registrations", {
          params: { page, limit: 10, search },
        }),
        api.get("/api/admin/dashboard/stats"),
      ]);
      setRecords(list.data.registrations);
      setPagination(list.data.pagination);
      setStats(summary.data);
    } catch (e) {
      if (e?.response?.status === 401) {
        onSessionExpired();
        return;
      }
      setError(getApiErrorMessage(e, "Unable to load dashboard data."));
    } finally {
      console.info(`[AdminDashboard] data load finished in ${Math.round(performance.now() - startedAt)}ms.`);
      setLoading(false);
    }
  }, [api, page, search, onSessionExpired]);
  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);
  useEffect(() => {
    const query = search.trim();
    if (!query) return undefined;

    let ignore = false;
    const timer = setTimeout(async () => {
      if (ignore) return;
      setSuggestionsLoading(true);
      setSuggestionsOpen(true);
      try {
        const response = await api.get("/api/admin/registrations/suggestions", {
          params: { search: query },
        });
        if (!ignore) setSuggestions(response.data.suggestions || []);
      } catch (e) {
        if (e?.response?.status === 401) {
          onSessionExpired();
          return;
        }
        if (!ignore) setSuggestions([]);
      } finally {
        if (!ignore) setSuggestionsLoading(false);
      }
    }, 180);

    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [api, search, onSessionExpired]);
  useEffect(() => {
    const closeSuggestions = (event) => {
      if (!event.target.closest(".dashboard-search")) setSuggestionsOpen(false);
    };
    document.addEventListener("mousedown", closeSuggestions);
    return () => document.removeEventListener("mousedown", closeSuggestions);
  }, []);
  useEffect(() => {
    if (!selected) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setSelected(null);
        setEditing(false);
        setEditForm(null);
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.body.style.overflow = previousOverflow;
    };
  }, [selected]);
  const remove = async (id) => {
    if (!window.confirm("Delete this registration record permanently?")) return;
    try {
      await api.delete(`/api/admin/registrations/${id}`);
      if (selected?._id === id) {
        setSelected(null);
        setEditing(false);
        setEditForm(null);
      }
      load();
    } catch (e) {
      if (e?.response?.status === 401) {
        onSessionExpired();
        return;
      }
      setError(getApiErrorMessage(e, "Unable to delete this registration."));
    }
  };
  const beginEdit = (record) => {
    setEditForm({
      fullName: record.fullName || "",
      mobileNumber: record.mobileNumber || "",
      dateOfBirth: record.dateOfBirth || "",
      village: record.village || "",
      playingRole: record.playingRole || "batting",
      jerseySize: record.jerseySize || "m",
      battingStyle: record.battingStyle || "",
      bowlingStyle: record.bowlingStyle || "",
      registrationStatus: record.registrationStatus || "PENDING",
    });
    setEditing(true);
  };
  const updateEditField = (field, value) => {
    setEditForm((current) => ({ ...current, [field]: value }));
  };
  const saveEdit = async () => {
    if (!selected || !editForm) return;
    setSaving(true);
    setError("");
    try {
      const response = await api.put(
        `/api/admin/registrations/${selected._id}`,
        editForm,
      );
      const updated = response.data.registration;
      setSelected(updated);
      setEditing(false);
      setEditForm(null);
      await load();
    } catch (e) {
      if (e?.response?.status === 401) {
        onSessionExpired();
        return;
      }
      setError(getApiErrorMessage(e, "Unable to update player details."));
    } finally {
      setSaving(false);
    }
  };
  return (
    <main className="admin-dashboard-page">
      <section
        className="admin-dashboard-card"
        aria-labelledby="dashboard-title"
      >
        <div className="dashboard-topbar">
          <div>
            <h1 id="dashboard-title">Player Details</h1>
            <p>Manage all cricket registration submissions</p>
          </div>
          <button className="dashboard-logout" onClick={onLogout}>
            LOCK DASHBOARD
          </button>
        </div>
        <div className="dashboard-tools">
          <div className="registration-count">
            <strong>{stats.totalRegisteredUsers || 0}</strong>
            <span>Total registered users</span>
          </div>
          <label className="dashboard-search">
            <span className="search-icon" aria-hidden="true">
              ⌕
            </span>
            <span className="sr-only">Search users</span>
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
                if (!e.target.value.trim()) {
                  setSuggestions([]);
                  setSuggestionsOpen(false);
                  setSuggestionsLoading(false);
                }
              }}
              onFocus={() => search.trim() && setSuggestionsOpen(true)}
              aria-label="Search registered players by registration number, name, or phone number"
              aria-autocomplete="list"
              aria-controls="player-search-suggestions"
              aria-expanded={suggestionsOpen}
              autoComplete="off"
              placeholder="Search REG number, name or phone..."
            />
            {suggestionsOpen && (
              <div
                id="player-search-suggestions"
                className="player-search-suggestions"
                role="listbox"
                aria-label="Matching registered players"
              >
                {suggestionsLoading ? (
                  <div className="player-search-suggestion-status" role="status">
                    Searching players...
                  </div>
                ) : suggestions.length ? (
                  suggestions.map((suggestion) => (
                    <button
                      type="button"
                      role="option"
                      aria-selected="false"
                      key={suggestion._id}
                      className="player-search-suggestion"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={async () => {
                        setSuggestionsOpen(false);
                        try {
                          const response = await api.get(
                            `/api/admin/registrations/${suggestion._id}`,
                          );
                          setSelected(response.data.registration);
                        } catch (e) {
                          if (e?.response?.status === 401) {
                            onSessionExpired();
                            return;
                          }
                          setError(getApiErrorMessage(e, "Unable to load player details."));
                        }
                      }}
                    >
                      {suggestion.passportPhoto?.dataUrl ? (
                        <img
                          src={suggestion.passportPhoto.dataUrl}
                          alt=""
                          className="player-search-avatar"
                        />
                      ) : (
                        <span className="player-search-avatar player-search-avatar-fallback" aria-hidden="true">
                          {suggestion.fullName?.charAt(0)?.toUpperCase() || "P"}
                        </span>
                      )}
                      <span className="player-search-suggestion-copy">
                        <strong>{suggestion.fullName}</strong>
                        <small>
                          {formatRegistrationNumber(suggestion.registrationNumber)} · {suggestion.mobileNumber} · {suggestion.playingRole}
                        </small>
                      </span>
                    </button>
                  ))
                ) : (
                  <div className="player-search-suggestion-status">
                    No matching players found
                  </div>
                )}
              </div>
            )}
          </label>
        </div>
        {error && (
          <div className="player-state-panel player-state-error" role="alert">
            <div className="player-state-error-icon" aria-hidden="true">!</div>
            <h2>Unable to Load Player Details. Please Try Again.</h2>
            <p>{error}</p>
            <button type="button" className="player-state-retry" onClick={load}>
              Retry
            </button>
          </div>
        )}
        <div className="dashboard-table-wrapper">
          {loading ? (
            <div className="player-loading-state" role="status" aria-live="polite">
              <div className="cricket-loader" aria-hidden="true">
                <div className="cricket-loader-ring" />
                <div className="cricket-loader-ball">
                  <span />
                </div>
              </div>
              <h2>
                Loading Player Details
                <span className="loading-dots" aria-hidden="true">
                  <i /><i /><i />
                </span>
              </h2>
              <p>Fetching player information securely.</p>
              <div className="player-loading-progress" aria-hidden="true">
                <span />
              </div>
            </div>
          ) : error ? null : records.length ? (
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Registration No.</th>
                  <th>Photo</th>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Village</th>
                  <th>Role</th>
                  <th>Submitted</th>
                  <th>Manage</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                    <tr
                      key={record._id}
                      className="dashboard-player-row"
                      role="button"
                      tabIndex={0}
                      aria-label={`View details for ${record.fullName}`}
                      onClick={() => setSelected(record)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setSelected(record);
                        }
                      }}
                    >
                      <td>
                        <strong>REGISTRATION NO: {formatRegistrationNumber(record.registrationNumber)}</strong>
                      </td>
                      <td>
                        {record.passportPhoto?.dataUrl ? (
                          <img
                            className="player-photo"
                            src={record.passportPhoto.dataUrl}
                            alt={`${record.fullName} passport`}
                          />
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>{record.fullName}</td>
                      <td>{record.mobileNumber}</td>
                      <td>{record.village}</td>
                      <td>{record.playingRole}</td>
                      <td>{new Date(record.createdAt).toLocaleDateString()}</td>
                      <td>
                        <button
                          className="dashboard-delete"
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelected(record);
                            beginEdit(record);
                          }}
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          ) : (
            <div className="player-state-panel" role="status">
              <h2>No Player Details Found.</h2>
            </div>
          )}
        </div>
        {!loading && !error && records.length > 0 && (
          <div className="dashboard-pagination">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Previous
            </button>
            <span>
              Page {page} of {pagination.pages || 1}
            </span>
            <button
              disabled={page >= (pagination.pages || 1)}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        )}
        {selected && (
          <div
            className="details-modal-backdrop"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setSelected(null);
                setEditing(false);
                setEditForm(null);
              }
            }}
          >
            <section
              className="details-panel"
              role="dialog"
              aria-modal="true"
              aria-labelledby="player-details-title"
            >
              <div className="details-actions details-actions-top">
                <button
                  className="details-edit"
                  type="button"
                  onClick={() => editing ? setEditing(false) : beginEdit(selected)}
                >
                  {editing ? "Cancel edit" : "Edit"}
                </button>
                <button
                  className="dashboard-close"
                  type="button"
                  aria-label="Close player details"
                  onClick={() => {
                    setSelected(null);
                    setEditing(false);
                    setEditForm(null);
                  }}
                >
                  ×
                </button>
              </div>
              <div className="details-content">
                {selected.passportPhoto?.dataUrl && (
                  <div className="details-photo-wrap">
                    <img
                      className="details-photo"
                      src={selected.passportPhoto.dataUrl}
                      alt={`${selected.fullName} passport`}
                    />
                  </div>
                )}
                {editing && editForm ? (
                  <div className="details-edit-form">
                    <h2 id="player-details-title">Edit {selected.fullName}</h2>
                    <div className="details-form-grid">
                      <label>Full name<input value={editForm.fullName} onChange={(e) => updateEditField("fullName", e.target.value)} /></label>
                      <label>Mobile number<input value={editForm.mobileNumber} maxLength={10} onChange={(e) => updateEditField("mobileNumber", e.target.value.replace(/\D/g, ""))} /></label>
                      <label>Date of birth<input type="date" value={editForm.dateOfBirth} onChange={(e) => updateEditField("dateOfBirth", e.target.value)} /></label>
                      <label>Village<input value={editForm.village} onChange={(e) => updateEditField("village", e.target.value)} /></label>
                      <label>Playing role
                        <select value={editForm.playingRole} onChange={(e) => updateEditField("playingRole", e.target.value)}>
                          <option value="batting">Batting</option>
                          <option value="bowling">Bowling</option>
                          <option value="all-rounder">All-rounder</option>
                        </select>
                      </label>
                      <label>Jersey size
                        <select value={editForm.jerseySize} onChange={(e) => updateEditField("jerseySize", e.target.value)}>
                          {["s", "m", "l", "xl", "xxl"].map((size) => <option key={size} value={size}>{size.toUpperCase()}</option>)}
                        </select>
                      </label>
                      <label>Batting style<input value={editForm.battingStyle} onChange={(e) => updateEditField("battingStyle", e.target.value)} /></label>
                      <label>Bowling style<input value={editForm.bowlingStyle} onChange={(e) => updateEditField("bowlingStyle", e.target.value)} /></label>
                      <label>Registration status
                        <select value={editForm.registrationStatus} onChange={(e) => updateEditField("registrationStatus", e.target.value)}>
                          <option value="PENDING">PENDING</option>
                          <option value="CONFIRMED">CONFIRMED</option>
                        </select>
                      </label>
                    </div>
                  </div>
                ) : (
                <div>
                  <h2 id="player-details-title">{selected.fullName}</h2>
                  <p>
                    <strong>Registration number:</strong>{" "}
                    {formatRegistrationNumber(selected.registrationNumber)}
                  </p>
                  <p>
                    <strong>Mobile number:</strong> {selected.mobileNumber}
                  </p>
                  <p>
                    <strong>Date of birth:</strong> {selected.dateOfBirth}
                  </p>
                  <p>
                    <strong>Age:</strong> {selected.age || "—"}
                  </p>
                  <p>
                    <strong>Village:</strong> {selected.village}
                  </p>
                  <p>
                    <strong>Playing role:</strong> {selected.playingRole}
                  </p>
                  <p>
                    <strong>Jersey size:</strong> {selected.jerseySize}
                  </p>
                  <p>
                    <strong>Batting style:</strong> {selected.battingStyle || "—"}
                  </p>
                  <p>
                    <strong>Bowling style:</strong> {selected.bowlingStyle || "—"}
                  </p>
                  <p>
                    <strong>Submitted:</strong>{" "}
                    {new Date(selected.createdAt).toLocaleString()}
                  </p>
                </div>
                )}
              </div>
              <div className="details-actions details-actions-bottom">
                {editing && (
                  <button
                    className="details-save"
                    type="button"
                    disabled={saving}
                    onClick={saveEdit}
                  >
                    {saving ? "Saving..." : "Save changes"}
                  </button>
                )}
                <button
                  className="details-delete"
                  type="button"
                  onClick={() => remove(selected._id)}
                >
                  Delete
                </button>
              </div>
            </section>
          </div>
        )}
      </section>
    </main>
  );
}
export default AdminDashboard;
