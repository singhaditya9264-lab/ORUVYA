import { useEffect, useState } from "react";
import { getAdminBookings } from "../../api/adminApi";
import { apiError, fmtDate, inr } from "../../lib/format";

const FILTERS = ["all", "pending", "confirmed", "completed", "rejected", "cancelled"];

export const AdminBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    getAdminBookings(filter === "all" ? undefined : filter)
      .then((r) => setBookings(r.data.data))
      .catch((e) => setError(apiError(e)))
      .finally(() => setLoading(false));
  }, [filter]);

  return (
    <main className="dash">
      <div className="dash-head"><div><p className="dash-eyebrow">MANAGE</p><h1>Bookings</h1></div></div>
      <div className="filter-bar">
        {FILTERS.map((f) => <button key={f} className={filter === f ? "active" : ""} onClick={() => setFilter(f)}>{f}</button>)}
      </div>
      {error && <div className="banner bad">{error}</div>}
      {loading ? <p className="page-loading">Loading…</p> : bookings.length === 0 ? <div className="empty">No bookings found.</div> : (
        <div className="table-wrap">
          <table className="tbl">
            <thead><tr><th>Customer</th><th>Vendor</th><th>Package</th><th>Event</th><th>Status</th><th>WhatsApp</th></tr></thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b._id}>
                  <td><strong>{b.customerName}</strong><small>{b.customerPhone}</small></td>
                  <td>{b.vendor?.businessName || "—"}<small>{b.vendor?.category}</small></td>
                  <td>{b.packageName}<small>{inr(b.packagePrice)}</small></td>
                  <td>{fmtDate(b.eventDate)}<small>{b.eventLocation}</small></td>
                  <td><span className={`badge ${b.status}`}>{b.status}</span></td>
                  <td title={b.whatsapp?.error || ""}><span className={`badge ${b.whatsapp?.status === "sent" ? "confirmed" : b.whatsapp?.status === "failed" ? "rejected" : ""}`}>{b.whatsapp?.status || "—"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
};
