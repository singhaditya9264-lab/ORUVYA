import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getVendorById, checkAvailability } from "../api/vendorApi";
import { createBooking } from "../api/bookingApi";
import { useAuth } from "../context/AuthContext";
import { apiError, inr, todayStr } from "../lib/format";
import { Seo } from "../components/Seo";
import { SITE_URL, idFromParam, vendorPath } from "../lib/seo";
import "../style/VendorDetails.css";
import "../style/Common.css";

const PLACEHOLDER = "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80";

export const VendorDetails = () => {
  const { id: param } = useParams();
  const id = idFromParam(param); // URL: /vendors/<slug>-<id> ya purana /vendors/<id>
  const { user } = useAuth();

  const [vendor, setVendor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeImage, setActiveImage] = useState(0);

  const [form, setForm] = useState({ packageId: "", eventDate: "", eventLocation: "", notes: "" });
  const [availability, setAvailability] = useState(null); // null | "checking" | true | false
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type, text }

  useEffect(() => {
    getVendorById(id)
      .then((res) => setVendor(res.data.data))
      .catch((err) => setError(apiError(err, "Failed to load vendor details.")))
      .finally(() => setLoading(false));
  }, [id]);

  const setField = (name, value) => setForm((f) => ({ ...f, [name]: value }));

  const onDateChange = async (value) => {
    setField("eventDate", value);
    setFeedback(null);
    if (!value) return setAvailability(null);
    setAvailability("checking");
    try {
      const { data } = await checkAvailability(id, value);
      setAvailability(data.available);
    } catch {
      setAvailability(null);
    }
  };

  const selectPackage = (pkgId) => {
    setField("packageId", pkgId);
    document.getElementById("booking-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.packageId || !form.eventDate || !form.eventLocation.trim()) {
      return setFeedback({ type: "error", text: "Please choose a package, date and location." });
    }
    try {
      setSubmitting(true);
      setFeedback(null);
      await createBooking({ vendorId: vendor._id, ...form });
      setFeedback({ type: "success", text: "Booking request sent! The vendor has been notified and will respond soon." });
      setForm({ packageId: "", eventDate: "", eventLocation: "", notes: "" });
      setAvailability(null);
    } catch (err) {
      setFeedback({ type: "error", text: apiError(err, "Failed to send booking request.") });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="vendor-not-found"><h2>Loading vendor details...</h2></div>;
  if (error || !vendor) {
    return (
      <div className="vendor-not-found">
        <Seo noindex title="Vendor not found | ORUVYA" />
        <h1>Vendor Not Found</h1>
        <p>{error}</p>
        <Link to="/vendors">Back to Vendors</Link>
      </div>
    );
  }

  const images = vendor.images || [];
  const cover = images[activeImage]?.url || PLACEHOLDER;
  const canBook = user?.role === "customer";

  // SEO: har vendor page ka apna title, description aur schema.org LocalBusiness data.
  // Rating / reviews jaan-boojh kar schema me nahi daale: Google sirf asli, verifiable reviews allow karta hai.
  const path = vendorPath(vendor);
  const about = (vendor.description || "").trim();
  const seoDescription =
    about.length >= 50
      ? about.slice(0, 155).trim()
      : `${vendor.businessName} is a ${vendor.category.toLowerCase()} in ${vendor.city}. View packages, check availability and send a booking request on ORUVYA.`;
  const seoJsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: vendor.businessName,
    description: seoDescription,
    url: `${SITE_URL}${path}`,
    image: images.map((i) => i.url).slice(0, 5),
    address: {
      "@type": "PostalAddress",
      addressLocality: vendor.city,
      ...(vendor.city?.toLowerCase() === "lucknow" ? { addressRegion: "Uttar Pradesh" } : {}),
      addressCountry: "IN",
    },
  };

  return (
    <main className="vendor-details">
      <Seo
        title={`${vendor.businessName} – ${vendor.category} in ${vendor.city} | ORUVYA`}
        description={seoDescription}
        path={path}
        image={images[0]?.url}
        type="profile"
        jsonLd={seoJsonLd}
      />
      <section className="vendor-cover">
        <img src={cover} alt={`${vendor.businessName} – ${vendor.category} in ${vendor.city}`} />
        <div className="cover-overlay">
          <div>
            <span>{vendor.category}</span>
            <h1>{vendor.businessName}</h1>
            <p>📍 {vendor.city}</p>
          </div>
        </div>
      </section>

      {images.length > 1 && (
        <div className="gallery-strip">
          {images.map((img, i) => (
            <img key={img.publicId} src={img.url} alt={`${vendor.businessName} photo ${i + 1}`} loading="lazy" className={i === activeImage ? "active" : ""} onClick={() => setActiveImage(i)} />
          ))}
        </div>
      )}

      <section className="vendor-main">
        <div className="vendor-description">
          <div className="vendor-heading">
            <div>
              {vendor.isVerified && <span className="verified">✓ Verified Vendor</span>}
              <h2>{vendor.businessName}</h2>
              <p>📍 {vendor.city}</p>
            </div>
            <div className="rating">
              ⭐ {vendor.rating || "New"}
              <small>({vendor.reviews} reviews)</small>
            </div>
          </div>

          <div className="about-vendor">
            <h3>About This Vendor</h3>
            <p>{vendor.description || "This vendor has not added a description yet."}</p>
          </div>

          <div className="packages">
            <h3>Packages</h3>
            {vendor.packages?.length > 0 ? (
              <div className="package-grid">
                {vendor.packages.map((pkg) => (
                  <div className={`package-card ${form.packageId === pkg._id ? "selected" : ""}`} key={pkg._id}>
                    <div className="package-top">
                      <h4>{pkg.name}</h4>
                      <strong>{inr(pkg.price)}</strong>
                    </div>
                    {pkg.duration && <p className="duration">⏱ {pkg.duration}</p>}
                    {pkg.features?.length > 0 && (
                      <ul>{pkg.features.map((f, i) => <li key={i}>✓ {f}</li>)}</ul>
                    )}
                    {canBook && <button onClick={() => selectPackage(pkg._id)}>{form.packageId === pkg._id ? "Selected" : "Select Package"}</button>}
                  </div>
                ))}
              </div>
            ) : (
              <p>No packages available for this vendor yet.</p>
            )}
          </div>
        </div>

        <aside className="booking-card" id="booking-card">
          <h3>Book This Vendor</h3>

          {!user ? (
            <>
              <p>Log in to send a booking request.</p>
              <Link to="/login" state={{ from: `/vendors/${id}` }} className="availability-btn btn-link">Login to Book</Link>
              <p className="muted">New here? <Link to="/register">Create an account</Link></p>
            </>
          ) : !canBook ? (
            <p>Only customer accounts can book vendors.</p>
          ) : (
            <form onSubmit={submit}>
              <label>Package</label>
              <select value={form.packageId} onChange={(e) => setField("packageId", e.target.value)}>
                <option value="">Select a package</option>
                {vendor.packages.map((p) => <option key={p._id} value={p._id}>{p.name} — {inr(p.price)}</option>)}
              </select>

              <label>Event Date</label>
              <input type="date" min={todayStr()} value={form.eventDate} onChange={(e) => onDateChange(e.target.value)} />
              {availability === "checking" && <p className="avail muted">Checking availability…</p>}
              {availability === true && <p className="avail ok">✓ Available on this date</p>}
              {availability === false && <p className="avail bad">✗ Not available on this date</p>}

              <label>Event Location</label>
              <input type="text" placeholder="Venue / city" value={form.eventLocation} onChange={(e) => setField("eventLocation", e.target.value)} />

              <label>Notes (optional)</label>
              <textarea rows="3" placeholder="Timings, style preferences…" value={form.notes} onChange={(e) => setField("notes", e.target.value)} />

              <button type="submit" className="availability-btn" disabled={submitting || availability === false}>
                {submitting ? "Sending…" : "Send Booking Request"}
              </button>
            </form>
          )}

          {feedback && (
            <div className={`feedback ${feedback.type}`}>
              {feedback.text}
              {feedback.type === "success" && <> <Link to="/my-bookings">View my bookings</Link></>}
            </div>
          )}

          <div className="booking-note">✓ Instant vendor notification<br />✓ Verified vendors<br />✓ Easy enquiry process</div>
        </aside>
      </section>
    </main>
  );
};
