import { useState } from "react";
import { updateMyVendor } from "../../api/vendorApi";
import { apiError } from "../../lib/format";
import { SERVED_CITIES } from "../../lib/serviceArea";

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
  const [geo, setGeo] = useState({ busy: false, ok: false, error: "" });

  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const hasLocation = Boolean(vendor.location?.coordinates?.length);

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

  // Vendor shop par khade hokar button dabaye: customers ko "X km away" sahi dikhega
  const setShopLocation = () => {
    setGeo({ busy: true, ok: false, error: "" });
    if (!navigator.geolocation) return setGeo({ busy: false, ok: false, error: "Your browser does not support location." });
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { data } = await updateMyVendor({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
          onChange(data.data);
          setGeo({ busy: false, ok: true, error: "" });
        } catch (err) {
          setGeo({ busy: false, ok: false, error: apiError(err) });
        }
      },
      (err) =>
        setGeo({
          busy: false,
          ok: false,
          error: err.code === 1 ? "Location permission was denied. Please allow it in your browser." : "Could not detect your location. Please try again.",
        }),
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  return (
    <form className="card" onSubmit={save}>
      <h3>Business profile</h3>
      <div className="fields">
        <div className="field"><label>Business name</label><input name="businessName" value={form.businessName} onChange={set} required /></div>
        <div className="field"><label>Service</label><input value={vendor.category} disabled /><small>Contact support to change your service type.</small></div>
        <div className="field">
          <label>City</label>
          <select name="city" value={form.city} onChange={set}>
            {!SERVED_CITIES.includes(form.city) && <option value={form.city}>{form.city} (not served yet)</option>}
            {SERVED_CITIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <small>ORUVYA is currently live only in Lucknow.</small>
        </div>
        <div className="field"><label>Address</label><input name="address" value={form.address} onChange={set} /></div>
        <div className="field full">
          <label>Shop location</label>
          <div className="save-row">
            <button type="button" className="btn" onClick={setShopLocation} disabled={geo.busy}>
              {geo.busy ? "Detecting…" : hasLocation ? "Update my shop location" : "Set my shop location"}
            </button>
            {geo.ok && <span className="ok-text">Location saved ✓</span>}
            {geo.error && <span className="err-text">{geo.error}</span>}
          </div>
          <small>
            Tap this while you are at your shop. Customers searching nearby will see how far you are.
            {!hasLocation && " Until you set it, we use the centre of your city."}
          </small>
        </div>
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
