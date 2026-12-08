import { useCallback, useEffect, useState } from "react";
import { getVendorBookings, updateBookingStatus } from "../../api/bookingApi";
import { apiError, fmtDate, inr } from "../../lib/format";
import { useNotifications } from "../../context/NotificationContext";

const FILTERS = ["all", "pending", "confirmed", "completed", "rejected", "cancelled"];

export const VendorBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const { items } = useNotifications(); // a live notification means the list may have changed

  const load = useCallback(async () => {
    try {
      const { data } = await getVendorBookings();
      setBookings(data.data);
    } catch (err) {
      setError(apiError(err, "Failed to load bookings"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load, items.length]);

  const change = async (id, status) => {
    setBusy(id);
    setError("");
    try {
      await updateBookingStatus(id, status);
      await load();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy("");
    }
  };

  const shown = filter === "all" ? bookings : bookings.filter((b) => b.status === filter);
  const waLink = (b) => `https://wa.me/${String(b.customerPhone).replace(/\D/g, "")}`;

  return (
    <>
      <div className="stats">
        <div className="stat"><span>Total requests</span><strong>{bookings.length}</strong></div>
        <div className="stat"><span>Awaiting your reply</span><strong>{bookings.filter((b) => b.status === "pending").length}</strong></div>
        <div className="stat"><span>Confirmed</span><strong>{bookings.filter((b) => b.status === "confirmed").length}</strong></div>
      </div>

      <div className="filter-bar">
        {FILTERS.map((f) => (
          <button key={f} className={filter === f ? "active" : ""} onClick={() => setFilter(f)}>{f}</button>
        ))}
      </div>

      {error && <div className="banner bad">{error}</div>}

      {loading ? (
        <p className="page-loading">Loading…</p>
      ) : shown.length === 0 ? (
        <div className="empty">No bookings here yet.</div>
      ) : (
        <div className="list">
          {shown.map((b) => (
            <article className="row-card" key={b._id}>
              <div>
                <h3>{b.customerName}</h3>
                <div className="meta">
                  <span><b>Package:</b> {b.packageName} ({inr(b.packagePrice)})</span>
                  <span><b>Event date:</b> {fmtDate(b.eventDate)}</span>
                  <span><b>Location:</b> {b.eventLocation}</span>
                  <span><b>Phone:</b> {b.customerPhone} · <a href={waLink(b)} target="_blank" rel="noreferrer">Chat on WhatsApp</a></span>
                  {b.notes && <span><b>Notes:</b> {b.notes}</span>}
                </div>
              </div>
              <div className="row-actions">
                <span className={`badge ${b.status}`}>{b.status}</span>
                <div className="btns">
                  {b.status === "pending" && (
                    <>
                      <button className="btn" disabled={busy === b._id} onClick={() => change(b._id, "confirmed")}>Accept</button>
                      <button className="btn danger" disabled={busy === b._id} onClick={() => change(b._id, "rejected")}>Decline</button>
                    </>
                  )}
                  {b.status === "confirmed" && (
                    <>
                      <button className="btn ghost" disabled={busy === b._id} onClick={() => change(b._id, "completed")}>Mark completed</button>
                      <button className="btn danger" disabled={busy === b._id} onClick={() => change(b._id, "cancelled")}>Cancel</button>
                    </>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
};
