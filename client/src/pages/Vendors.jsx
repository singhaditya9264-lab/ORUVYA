import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import "../style/Vendors.css";
import { getVendors } from "../api/vendorApi";
import { CATEGORIES, apiError } from "../lib/format";
import { useUserLocation } from "../context/LocationContext";
import { NEARBY_RADIUS_KM } from "../lib/serviceArea";
import { Seo } from "../components/Seo";
import { LANDING_PAGES, SITE_URL, landingForCategory, vendorPath } from "../lib/seo";

const PLACEHOLDER = "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80";

// landing = lib/seo.js ke LANDING_PAGES me se ek (jaise /wedding-photographers-in-lucknow), /vendors par undefined
export const Vendors = ({ landing }) => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const category = params.get("category") || landing?.category || "All";
  const q = params.get("q") || "";
  const page = Number(params.get("page")) || 1;

  const { status: geoStatus, coords } = useUserLocation();
  const [search, setSearch] = useState(q);
  const [result, setResult] = useState({ data: [], pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: "", ...changes }).forEach(([k, v]) => (v && v !== "All" ? next.set(k, v) : next.delete(k)));
    setParams(next);
  };

  // Primitive values: effect sirf asli badlav par chale
  const lat = coords?.lat;
  const lng = coords?.lng;
  const detecting = geoStatus === "detecting";

  useEffect(() => {
    if (detecting) return; // location aane (ya fail hone) ka intezaar, taaki do baar fetch na ho
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setError("");
    const query = { category: category === "All" ? undefined : category, q: q || undefined, page };
    if (lat !== undefined && lng !== undefined) Object.assign(query, { lat, lng, radius: NEARBY_RADIUS_KM });

    getVendors(query)
      .then((res) => !cancelled && setResult(res.data))
      .catch((err) => !cancelled && setError(apiError(err, "Unable to load vendors. Please try again.")))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [category, q, page, lat, lng, detecting]);

  // Chips: category ke liye saaf landing URL, baaki ke liye /vendors
  const chipTarget = (c) => (c === "All" ? "/vendors" : landingForCategory(c)?.path ?? `/vendors?category=${encodeURIComponent(c)}`);

  // /vendors?category=Photographer ka canonical landing page hota hai (duplicate content se bachne ke liye)
  const pageLanding = landing ?? landingForCategory(params.get("category"));
  const seoPath = pageLanding ? pageLanding.path : "/vendors";
  const seoTitle = pageLanding?.title ?? "Wedding Vendors in Lucknow – Photographers, Makeup & Mehndi Artists | ORUVYA";
  const seoDescription =
    pageLanding?.description ??
    "Browse wedding photographers, bridal makeup artists and mehndi artists in Lucknow. Compare packages, check availability and book online with ORUVYA.";
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: pageLanding?.h1 ?? "Vendors", item: `${SITE_URL}${seoPath}` },
    ],
  };

  return (
    <main className="vendors-page">
      <Seo title={seoTitle} description={seoDescription} path={seoPath} noindex={Boolean(q)} jsonLd={breadcrumb} />

      <section className="vendors-header">
        <p>ORUVYA VENDORS</p>
        <h1>{landing?.h1 ?? "Find Wedding Professionals"}</h1>
        <span>
          {landing
            ? landing.description
            : "Discover trusted photographers, makeup artists and mehndi artists near you."}
        </span>
      </section>

      <form
        className="vendor-search"
        onSubmit={(e) => {
          e.preventDefault();
          update({ q: search.trim() });
        }}
      >
        <input placeholder="Search by name, city or style…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <button type="submit">Search</button>
      </form>

      <section className="vendor-filters">
        {["All", ...CATEGORIES].map((c) => (
          <button key={c} className={category === c ? "active" : ""} onClick={() => navigate(chipTarget(c))}>
            {c}
          </button>
        ))}
      </section>

      {result.nearby && !loading && !error && <p className="nearby-note">Showing vendors within {result.radiusKm} km of your location</p>}

      {loading || detecting ? (
        <div className="vendors-status"><h2>Loading vendors...</h2></div>
      ) : error ? (
        <div className="vendors-status error"><h2>{error}</h2></div>
      ) : result.data.length === 0 ? (
        <div className="vendors-status">
          <h2>No vendors found</h2>
          <p>Try another category or search.</p>
        </div>
      ) : (
        <>
          <section className="vendor-grid">
            {result.data.map((vendor) => (
              <article className="vendor-card" key={vendor._id}>
                <div className="vendor-image">
                  <img src={vendor.images?.[0]?.url || PLACEHOLDER} alt={`${vendor.businessName} – ${vendor.category} in ${vendor.city}`} loading="lazy" />
                  {vendor.isVerified && <span className="verified">✓ Verified</span>}
                </div>
                <div className="vendor-info">
                  <p className="vendor-category">{vendor.category}</p>
                  <h2>{vendor.businessName}</h2>
                  <p className="location">
                    📍 {vendor.city}
                    {vendor.distanceKm != null && <span className="distance"> · {vendor.distanceKm} km away</span>}
                  </p>
                  <div className="vendor-bottom">
                    <div>
                      <strong>★ {vendor.rating || "New"}</strong>
                      <p>{vendor.reviews} reviews</p>
                    </div>
                    <Link to={vendorPath(vendor)}>View Profile</Link>
                  </div>
                </div>
              </article>
            ))}
          </section>

          {result.pages > 1 && (
            <div className="pager">
              <button disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>← Prev</button>
              <span>Page {result.page} of {result.pages}</span>
              <button disabled={page >= result.pages} onClick={() => update({ page: String(page + 1) })}>Next →</button>
            </div>
          )}
        </>
      )}

      {landing && (
        <section className="seo-text">
          <h2>{landing.label} in Lucknow</h2>
          {landing.intro.map((t) => <p key={t}>{t}</p>)}
          <p lang="hi">{landing.hindi}</p>
          <div className="seo-links">
            {LANDING_PAGES.filter((l) => l.path !== landing.path).map((l) => (
              <Link key={l.path} to={l.path}>{l.label} in Lucknow</Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
};
