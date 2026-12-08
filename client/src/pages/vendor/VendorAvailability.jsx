import { useState } from "react";
import { setBlockedDates } from "../../api/vendorApi";
import { apiError, fmtDate, todayStr } from "../../lib/format";

export const VendorAvailability = ({ vendor, onChange }) => {
  const [date, setDate] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const blocked = vendor.blockedDates.map((d) => d.slice(0, 10));

  const save = async (dates) => {
    setBusy(true);
    setError("");
    try {
      const { data } = await setBlockedDates(dates);
      onChange(data.data);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  const add = (e) => {
    e.preventDefault();
    if (date && !blocked.includes(date)) save([...blocked, date]);
    setDate("");
  };

  return (
    <div className="card">
      <h3>Dates you're unavailable</h3>
      <p className="muted" style={{ marginBottom: 14 }}>
        Customers can't book these days. Days with a confirmed booking are blocked automatically.
      </p>
      <form onSubmit={add} style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <input type="date" min={todayStr()} value={date} onChange={(e) => setDate(e.target.value)} style={{ padding: 10, border: "1px solid #ddd", borderRadius: 6 }} />
        <button className="btn" disabled={!date || busy}>Block date</button>
      </form>
      {error && <p className="err-text" style={{ marginTop: 10 }}>{error}</p>}
      <div className="chips">
        {blocked.length === 0 && <span className="muted">No blocked dates.</span>}
        {blocked.map((d) => (
          <span className="chip" key={d}>
            {fmtDate(d)}
            <button onClick={() => save(blocked.filter((x) => x !== d))} aria-label="Unblock">✕</button>
          </span>
        ))}
      </div>
    </div>
  );
};
