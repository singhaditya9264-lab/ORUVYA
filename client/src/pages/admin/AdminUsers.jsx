import { useCallback, useEffect, useState } from "react";
import { getAdminUsers, updateAdminUser } from "../../api/adminApi";
import { useAuth } from "../../context/AuthContext";
import { apiError, fmtDate } from "../../lib/format";

const FILTERS = ["all", "customer", "vendor", "admin"];

export const AdminUsers = () => {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await getAdminUsers(filter === "all" ? undefined : filter);
      setUsers(data.data);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const toggle = async (u) => {
    const verb = u.isActive ? "deactivate" : "reactivate";
    if (!window.confirm(`Do you want to ${verb} ${u.name}?`)) return;
    try {
      await updateAdminUser(u._id, { isActive: !u.isActive });
      load();
    } catch (err) {
      setError(apiError(err));
    }
  };

  return (
    <main className="dash">
      <div className="dash-head"><div><p className="dash-eyebrow">MANAGE</p><h1>Users</h1></div></div>
      <div className="filter-bar">
        {FILTERS.map((f) => <button key={f} className={filter === f ? "active" : ""} onClick={() => setFilter(f)}>{f}</button>)}
      </div>
      {error && <div className="banner bad">{error}</div>}
      {loading ? <p className="page-loading">Loading…</p> : (
        <div className="table-wrap">
          <table className="tbl">
            <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Joined</th><th>Status</th><th /></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td><strong>{u.name}</strong></td><td>{u.email}</td><td>{u.phone}</td>
                  <td style={{ textTransform: "capitalize" }}>{u.role}</td><td>{fmtDate(u.createdAt)}</td>
                  <td><span className={`badge ${u.isActive ? "approved" : "suspended"}`}>{u.isActive ? "active" : "deactivated"}</span></td>
                  <td>{u._id !== me._id && <button className={`btn ${u.isActive ? "danger" : ""}`} onClick={() => toggle(u)}>{u.isActive ? "Deactivate" : "Reactivate"}</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
};
