import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { VendorBookings } from "./VendorBookings";
import { VendorProfile } from "./VendorProfile";
import { VendorPackages } from "./VendorPackages";
import { VendorPhotos } from "./VendorPhotos";
import { VendorAvailability } from "./VendorAvailability";
import "../../style/Common.css";
import "../../style/Dashboard.css";

const TABS = [
  ["bookings", "Bookings"],
  ["profile", "Profile"],
  ["packages", "Packages"],
  ["photos", "Photos"],
  ["availability", "Availability"],
];

const STATUS_NOTE = {
  pending: ["warn", "Your profile is waiting for admin approval. Finish setting it up now — it goes live to customers once approved."],
  rejected: ["bad", "Your profile was not approved. Update your details and contact support."],
  suspended: ["bad", "Your profile is suspended and hidden from customers. Contact support."],
};

export const VendorDashboard = () => {
  const { vendor, setVendor } = useAuth();
  const [tab, setTab] = useState("bookings");

  if (!vendor) return <p className="page-loading">Vendor profile not found.</p>;
  const note = STATUS_NOTE[vendor.status];
  const onChange = setVendor; // every vendor API call returns the updated vendor

  return (
    <main className="dash">
      <div className="dash-head">
        <div>
          <p className="dash-eyebrow">VENDOR DASHBOARD</p>
          <h1>{vendor.businessName}</h1>
          <p>{vendor.category} · {vendor.city} <span className={`badge ${vendor.status}`} style={{ marginLeft: 8 }}>{vendor.status}</span></p>
        </div>
        {vendor.status === "approved" && <Link to={`/vendors/${vendor._id}`} className="btn ghost">View public profile</Link>}
      </div>

      {note && <div className={`banner ${note[0]}`}>{note[1]}</div>}
      {vendor.status === "approved" && vendor.packages.length === 0 && (
        <div className="banner warn">Add at least one package so customers can book you.</div>
      )}

      <div className="tabs">
        {TABS.map(([key, label]) => (
          <button key={key} className={tab === key ? "active" : ""} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>

      {tab === "bookings" && <VendorBookings />}
      {tab === "profile" && <VendorProfile vendor={vendor} onChange={onChange} />}
      {tab === "packages" && <VendorPackages vendor={vendor} onChange={onChange} />}
      {tab === "photos" && <VendorPhotos vendor={vendor} onChange={onChange} />}
      {tab === "availability" && <VendorAvailability vendor={vendor} onChange={onChange} />}
    </main>
  );
};
