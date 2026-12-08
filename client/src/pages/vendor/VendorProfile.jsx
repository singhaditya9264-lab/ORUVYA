import { useState } from "react";
import { updateMyVendor } from "../../api/vendorApi";
import { apiError } from "../../lib/format";

export const VendorProfile = ({ vendor, onChange }) => {
  const [form, setForm] = useState({
    businessName: vendor.businessName,
    description: vendor.description || "",
    city: vendor.city,
    address: vendor.address || "",
    phone: vendor.phone || "",
    whatsappNumber: vendor.whatsappNumber || "",
  });
  const [state, setState] = useState({ saving: false, ok: false, error: "" });

  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setState({ saving: true, ok: false, error: "" });
    try {
      const { data } = await updateMyVendor(form);
      onChange(data.data);
      setState({ saving: false, ok: true, error: "" });
    } catch (err) {
      setState({ saving: false, ok: false, error: apiError(err) });
    }
  };

  return (
    <form className="card" onSubmit={save}>
      <h3>Business profile</h3>
      <div className="fields">
        <div className="field"><label>Business name</label><input name="businessName" value={form.businessName} onChange={set} required /></div>
        <div className="field"><label>Service</label><input value={vendor.category} disabled /><small>Contact support to change your service type.</small></div>
        <div className="field"><label>City</label><input name="city" value={form.city} onChange={set} required /></div>
        <div className="field"><label>Address</label><input name="address" value={form.address} onChange={set} /></div>
        <div className="field"><label>Phone (shown to confirmed customers)</label><input name="phone" value={form.phone} onChange={set} /></div>
        <div className="field">
          <label>WhatsApp number for booking alerts</label>
          <input name="whatsappNumber" value={form.whatsappNumber} onChange={set} placeholder="e.g. 9876543210" />
          <small>New booking requests are sent to this number on WhatsApp.</small>
        </div>
        <div className="field full"><label>About your work</label><textarea name="description" rows="5" value={form.description} onChange={set} /></div>
      </div>
      <div className="save-row">
        <button className="btn" disabled={state.saving}>{state.saving ? "Saving…" : "Save changes"}</button>
        {state.ok && <span className="ok-text">Saved ✓</span>}
        {state.error && <span className="err-text">{state.error}</span>}
      </div>
    </form>
  );
};
