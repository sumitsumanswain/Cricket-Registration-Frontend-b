import { useCallback, useEffect, useState } from "react";
import { getApiErrorMessage } from "../api.js";
import "./admin-dashbord.css";

function AdminDashboard({ api, onLogout }) {
  const [records, setRecords] = useState([]);
  const [stats, setStats] = useState({ totalRegistrations: 0 });
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ pages: 1 });
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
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
      setError(getApiErrorMessage(e, "Unable to load dashboard data."));
    } finally {
      console.info(`[AdminDashboard] data load finished in ${Math.round(performance.now() - startedAt)}ms.`);
      setLoading(false);
    }
  }, [api, page, search]);
  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);
  useEffect(() => {
    if (!selected) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setSelected(null);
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
      if (selected?._id === id) setSelected(null);
      load();
    } catch (e) {
      setError(getApiErrorMessage(e, "Unable to delete this registration."));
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
            Log out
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
              }}
              placeholder="Search name or phone..."
            />
          </label>
        </div>
        {error && (
          <p className="admin-error" role="alert">
            {error}
          </p>
        )}
        <div className="dashboard-table-wrapper">
          {loading && <p className="dashboard-empty">Loading registrations…</p>}
          <table className="dashboard-table">
            <thead>
              <tr>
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
              {!loading && records.length ? (
                records.map((record) => (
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
                          remove(record._id);
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              ) : !loading ? (
                <tr>
                  <td className="dashboard-empty" colSpan="7">
                    No registrations found.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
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
        {selected && (
          <div
            className="details-modal-backdrop"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setSelected(null);
            }}
          >
            <section
              className="details-panel"
              role="dialog"
              aria-modal="true"
              aria-labelledby="player-details-title"
            >
              <div className="details-actions">
                <button
                  className="details-delete"
                  type="button"
                  onClick={() => remove(selected._id)}
                >
                  Delete
                </button>
                <button
                  className="dashboard-close"
                  type="button"
                  aria-label="Close player details"
                  onClick={() => setSelected(null)}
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
                <div>
                  <h2 id="player-details-title">{selected.fullName}</h2>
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
              </div>
            </section>
          </div>
        )}
      </section>
    </main>
  );
}
export default AdminDashboard;
