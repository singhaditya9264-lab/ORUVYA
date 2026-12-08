import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getStats } from "../../api/adminApi";
import { apiError } from "../../lib/format";

export const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getStats().then((r) => setStats(r.data.data)).catch((e) => setError(apiError(e)));
  }, []);

  if (error) return <main className="dash"><div className="banner bad">{error}</div></main>;
  if (!stats) return <p className="page-loading">Loading…</p>;

  const count = (list, key) => list.find((x) => x._id === key)?.count || 0;

  return (
    <main className="dash">
      <div className="dash-head">
        <div>
          <p className="dash-eyebrow">OVERVIEW</p>
          <h1>Dashboard</h1>
        </div>
      </div>

      {stats.pendingVendors > 0 && (
        <div className="banner warn">
          {stats.pendingVendors} vendor{stats.pendingVendors > 1 ? "s are" : " is"} waiting for approval. <Link to="/admin/vendors">Review now →</Link>
        </div>
      )}

      <div className="stats">
        <div className="stat"><span>Customers</span><strong>{stats.customers}</strong></div>
        <div className="stat"><span>Approved vendors</span><strong>{stats.approvedVendors}</strong></div>
        <div className="stat"><span>Pending vendors</span><strong>{stats.pendingVendors}</strong></div>
        <div className="stat"><span>Total bookings</span><strong>{stats.bookings}</strong></div>
        <div className="stat"><span>Pending bookings</span><strong>{stats.pendingBookings}</strong></div>
      </div>

      <div className="card">
        <h3>Approved vendors by service</h3>
        <div className="chips">
          {["Photographer", "Makeup Artist", "Mehndi Artist"].map((c) => (
            <span className="chip" key={c}>{c}: <strong>{count(stats.vendorsByCategory, c)}</strong></span>
          ))}
        </div>
      </div>
      <div className="card">
        <h3>Bookings by status</h3>
        <div className="chips">
          {["pending", "confirmed", "completed", "rejected", "cancelled"].map((s) => (
            <span className="chip" key={s}>{s}: <strong>{count(stats.bookingsByStatus, s)}</strong></span>
          ))}
        </div>
      </div>
    </main>
  );
};
