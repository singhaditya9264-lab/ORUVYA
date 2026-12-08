import { useState } from "react";
import { addPackage, deletePackage, updatePackage } from "../../api/vendorApi";
import { apiError, inr } from "../../lib/format";

const EMPTY = { name: "", price: "", duration: "", features: "" };

export const VendorPackages = ({ vendor, onChange }) => {
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const edit = (p) => {
    setEditingId(p._id);
    setForm({ name: p.name, price: String(p.price), duration: p.duration || "", features: (p.features || []).join("\n") });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const reset = () => {
    setEditingId(null);
    setForm(EMPTY);
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const payload = {
      name: form.name,
      price: Number(form.price),
      duration: form.duration,
      features: form.features.split("\n").map((f) => f.trim()).filter(Boolean),
    };
    try {
      const { data } = editingId ? await updatePackage(editingId, payload) : await addPackage(payload);
      onChange(data.data);
      reset();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this package?")) return;
    try {
      const { data } = await deletePackage(id);
      onChange(data.data);
      if (editingId === id) reset();
    } catch (err) {
      setError(apiError(err));
    }
  };

  return (
    <>
      <form className="card" onSubmit={save}>
        <h3>{editingId ? "Edit package" : "Add a package"}</h3>
        <div className="fields">
          <div className="field"><label>Package name</label><input name="name" value={form.name} onChange={set} placeholder="e.g. Bridal Mehndi" required /></div>
          <div className="field"><label>Price (₹)</label><input name="price" type="number" min="0" value={form.price} onChange={set} required /></div>
          <div className="field"><label>Duration</label><input name="duration" value={form.duration} onChange={set} placeholder="e.g. 4 Hours" /></div>
          <div className="field full"><label>What's included (one per line)</label><textarea name="features" rows="4" value={form.features} onChange={set} /></div>
        </div>
        <div className="save-row">
          <button className="btn" disabled={busy}>{editingId ? "Update package" : "Add package"}</button>
          {editingId && <button type="button" className="btn ghost" onClick={reset}>Cancel</button>}
          {error && <span className="err-text">{error}</span>}
        </div>
      </form>

      <div className="card">
        <h3>Your packages</h3>
        {vendor.packages.length === 0 ? (
          <p className="muted">No packages yet. Customers can only book once you add at least one.</p>
        ) : (
          vendor.packages.map((p) => (
            <div className="pkg-row" key={p._id}>
              <div>
                <strong>{p.name}</strong> — {inr(p.price)} {p.duration && <span className="muted">· {p.duration}</span>}
                {p.features?.length > 0 && <ul>{p.features.map((f, i) => <li key={i}>{f}</li>)}</ul>}
              </div>
              <div className="btns" style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                <button className="btn ghost" onClick={() => edit(p)}>Edit</button>
                <button className="btn danger" onClick={() => remove(p._id)}>Delete</button>
              </div>
            </div>
          ))
        )}
      </div>
    </>
  );
};
