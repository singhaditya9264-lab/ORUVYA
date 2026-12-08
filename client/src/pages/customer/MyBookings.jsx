import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMyBookings, updateBookingStatus } from "../../api/bookingApi";
import { apiError, fmtDate, inr } from "../../lib/format";
import "../../style/Common.css";
import "../../style/Dashboard.css";

export const MyBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const { data } = await getMyBookings();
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
  }, [load]);

  const cancel = async (id) => {
    if (!window.confirm("Cancel this booking request?")) return;
    try {
      await updateBookingStatus(id, "cancelled");
      load();
    } catch (err) {
      setError(apiError(err));
    }
  };

  return (
    <main className="dash">
      <div className="dash-head">
        <div>
          <p className="dash-eyebrow">MY ACCOUNT</p>
          <h1>My Bookings</h1>
          <p>Track your requests and see when vendors respond.</p>
        </div>
        <Link to="/vendors" className="btn">Find more vendors</Link>
      </div>

      {error && <div className="banner bad">{error}</div>}

      {loading ? (
        <p className="page-loading">Loading…</p>
      ) : bookings.length === 0 ? (
        <div className="empty">You haven't made any booking requests yet.</div>
      ) : (
        <div className="list">
          {bookings.map((b) => (
            <article className="row-card" key={b._id}>
              <div>
                <h3>{b.vendor?.businessName || "Vendor unavailable"}</h3>
                <div className="meta">
                  <span><b>Service:</b> {b.vendor?.category || "—"} · {b.packageName} ({inr(b.packagePrice)})</span>
                  <span><b>Event date:</b> {fmtDate(b.eventDate)}</span>
                  <span><b>Location:</b> {b.eventLocation}</span>
                  {b.vendor?.phone && b.status === "confirmed" && <span><b>Vendor phone:</b> {b.vendor.phone}</span>}
                </div>
              </div>
              <div className="row-actions">
                <span className={`badge ${b.status}`}>{b.status}</span>
                {["pending", "confirmed"].includes(b.status) && (
                  <button className="btn danger" onClick={() => cancel(b._id)}>Cancel</button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
};
