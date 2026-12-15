import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { updateMe } from "../api/authApi";
import { apiError, fmtDate, initials } from "../lib/format";
import { homeFor } from "../lib/roles";
import { vendorPath } from "../lib/seo";
import "../style/Common.css";
import "../style/Dashboard.css";
import "../style/Profile.css";

const ROLE_TEXT = { customer: "Customer", vendor: "Vendor", admin: "Admin" };
const HOME_TEXT = { customer: "My Bookings", vendor: "Vendor Dashboard", admin: "Admin Panel" };

export const Profile = () => {
  const { user, vendor, refresh, resetPassword } = useAuth();
  const [form, setForm] = useState({ name: user.name, phone: user.phone });
  const [state, setState] = useState({ saving: false, ok: false, error: "" });
  const [pw, setPw] = useState({ busy: false, msg: "", error: "" });

  const changed = form.name.trim() !== user.name || form.phone.trim() !== user.phone;
  const set = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setState({ saving: false, ok: false, error: "" });
  };

  const save = async (e) => {
    e.preventDefault();
    setState({ saving: true, ok: false, error: "" });
    try {
      await updateMe({ name: form.name.trim(), phone: form.phone.trim() });
      await refresh(); // header aur baaki pages me naya naam turant dikhe
      setState({ saving: false, ok: true, error: "" });
    } catch (err) {
      setState({ saving: false, ok: false, error: apiError(err, "Could not save your profile") });
    }
  };

  const sendReset = async () => {
    setPw({ busy: true, msg: "", error: "" });
    try {
      await resetPassword(user.email);
      setPw({ busy: false, msg: `Password reset link sent to ${user.email}`, error: "" });
    } catch {
      setPw({ busy: false, msg: "", error: "Could not send the reset email. Please try again." });
    }
  };

  return (
    <main className="dash profile-page">
      <div className="profile-hero">
        <div className="profile-avatar" aria-hidden="true">{initials(user.name)}</div>
        <div>
          <p className="dash-eyebrow">MY PROFILE</p>
          <h1>{user.name}</h1>
          <p className="profile-sub">
            <span className="badge approved">{ROLE_TEXT[user.role] || user.role}</span>
            <span>{user.email}</span>
            {user.createdAt && <span>Member since {fmtDate(user.createdAt)}</span>}
          </p>
        </div>
        <Link to={homeFor(user.role)} className="btn ghost">{HOME_TEXT[user.role] || "Home"}</Link>
      </div>

      <div className="profile-grid">
        <form className="card" onSubmit={save}>
          <h3>Personal details</h3>
          <div className="fields">
            <div className="field">
              <label htmlFor="p-name">Full name</label>
              <input id="p-name" name="name" value={form.name} onChange={set} required minLength={2} maxLength={80} />
            </div>
            <div className="field">
              <label htmlFor="p-phone">Phone number</label>
              <input id="p-phone" name="phone" value={form.phone} onChange={set} required inputMode="tel" />
            </div>
            <div className="field full">
              <label htmlFor="p-email">Email</label>
              <input id="p-email" value={user.email} disabled />
              <small>Your email is your login, so it can't be changed here.</small>
            </div>
          </div>
          <div className="save-row">
            <button className="btn" disabled={state.saving || !changed}>{state.saving ? "Saving…" : "Save changes"}</button>
            {state.ok && <span className="ok-text">Saved ✓</span>}
            {state.error && <span className="err-text">{state.error}</span>}
          </div>
        </form>

        <div className="profile-side">
          {user.role === "vendor" && vendor && (
            <section className="card">
              <h3>Your business</h3>
              <p className="profile-biz">{vendor.businessName}</p>
              <p className="profile-muted">
                {vendor.category} · {vendor.city}
                <span className={`badge ${vendor.status}`} style={{ marginLeft: 8 }}>{vendor.status}</span>
              </p>
              <ul className="profile-stats">
                <li><strong>★ {vendor.rating || "New"}</strong><span>{vendor.reviews || 0} reviews</span></li>
                <li><strong>{vendor.packages?.length ?? 0}</strong><span>packages</span></li>
                <li><strong>{vendor.images?.length ?? 0}</strong><span>photos</span></li>
              </ul>
              <div className="profile-actions">
                <Link to="/vendor/dashboard" className="btn">Edit business profile</Link>
                {vendor.status === "approved" && <Link to={vendorPath(vendor)} className="btn ghost">View public page</Link>}
              </div>
              <p className="profile-muted small">Business phone, WhatsApp number, address and shop location are edited in Dashboard → Profile.</p>
            </section>
          )}

          <section className="card">
            <h3>Security</h3>
            <p className="profile-muted">We'll email you a link to set a new password.</p>
            <div className="save-row">
              <button type="button" className="btn ghost" onClick={sendReset} disabled={pw.busy}>
                {pw.busy ? "Sending…" : "Change password"}
              </button>
            </div>
            {pw.msg && <p className="ok-text profile-note">{pw.msg}</p>}
            {pw.error && <p className="err-text profile-note">{pw.error}</p>}
          </section>
        </div>
      </div>
    </main>
  );
};
