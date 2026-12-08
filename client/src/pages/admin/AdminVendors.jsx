import { useCallback, useEffect, useState } from "react";
import { getAdminVendors, updateAdminVendor } from "../../api/adminApi";
import { apiError, fmtDate } from "../../lib/format";

const FILTERS = ["all", "pending", "approved", "rejected", "suspended"];

export const AdminVendors = () => {
  const [vendors, setVendors] = useState([]);
  const [filter, setFilter] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await getAdminVendors(filter === "all" ? undefined : filter);
      setVendors(data.data);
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

  const update = async (id, changes) => {
    setBusy(id);
    setError("");
    try {
      await updateAdminVendor(id, changes);
      await load();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy("");
    }
  };

  return (
    <main className="dash">
      <div className="dash-head">
        <div><p className="dash-eyebrow">MANAGE</p><h1>Vendors</h1><p>Approve new vendors before they appear to customers.</p></div>
      </div>

      <div className="filter-bar">
        {FILTERS.map((f) => <button key={f} className={filter === f ? "active" : ""} onClick={() => setFilter(f)}>{f}</button>)}
      </div>
      {error && <div className="banner bad">{error}</div>}

      {loading ? <p className="page-loading">Loading…</p> : vendors.length === 0 ? (
        <div className="empty">No {filter === "all" ? "" : filter} vendors.</div>
      ) : (
        <div className="table-wrap">
          <table className="tbl">
            <thead><tr><th>Business</th><th>Owner</th><th>Service</th><th>Joined</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {vendors.map((v) => (
                <tr key={v._id}>
                  <td><strong>{v.businessName}</strong> {v.isVerified && <span title="Verified">✓</span>}<small>{v.city} · {v.packages.length} packages · {v.images.length} photos</small></td>
                  <td>{v.owner?.name}<small>{v.owner?.email}</small><small>{v.owner?.phone}</small></td>
                  <td>{v.category}</td>
                  <td>{fmtDate(v.createdAt)}</td>
                  <td><span className={`badge ${v.status}`}>{v.status}</span></td>
                  <td>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {v.status !== "approved" && <button className="btn" disabled={busy === v._id} onClick={() => update(v._id, { status: "approved" })}>Approve</button>}
                      {v.status === "pending" && <button className="btn danger" disabled={busy === v._id} onClick={() => update(v._id, { status: "rejected" })}>Reject</button>}
                      {v.status === "approved" && <button className="btn danger" disabled={busy === v._id} onClick={() => update(v._id, { status: "suspended" })}>Suspend</button>}
                      <button className="btn ghost" disabled={busy === v._id} onClick={() => update(v._id, { isVerified: !v.isVerified })}>{v.isVerified ? "Unverify" : "Verify"}</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
};
