import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { DEFAULT_DESCRIPTION, DEFAULT_IMAGE, SITE_NAME, SITE_URL } from "../lib/seo";

// React 19 ke head-tags static index.html ke tags ke saath duplicate ban jaate hain,
// isliye yahan tags ko seedha "upsert" karte hain (ho to badlo, na ho to banao).
const upsertMeta = (attr, key, content) => {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
};

const upsertLink = (rel, href) => {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
};

const absolute = (url) => (/^https?:\/\//i.test(url) ? url : `${SITE_URL}${url.startsWith("/") ? "" : "/"}${url}`);

export const Seo = ({ title, description = DEFAULT_DESCRIPTION, path, image = DEFAULT_IMAGE, type = "website", noindex = false, jsonLd }) => {
  const { pathname } = useLocation();
  const canonical = `${SITE_URL}${path ?? pathname}`;
  const imageUrl = absolute(image);
  const ld = jsonLd ? JSON.stringify(jsonLd) : "";

  useEffect(() => {
    if (title) document.title = title;
    upsertMeta("name", "description", description);
    upsertMeta("name", "robots", noindex ? "noindex,follow" : "index,follow,max-image-preview:large");
    upsertLink("canonical", canonical);

    upsertMeta("property", "og:site_name", SITE_NAME);
    upsertMeta("property", "og:type", type);
    upsertMeta("property", "og:title", title || SITE_NAME);
    upsertMeta("property", "og:description", description);
    upsertMeta("property", "og:url", canonical);
    upsertMeta("property", "og:image", imageUrl);
    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", title || SITE_NAME);
    upsertMeta("name", "twitter:description", description);
    upsertMeta("name", "twitter:image", imageUrl);

    let script = document.getElementById("seo-jsonld");
    if (ld) {
      if (!script) {
        script = document.createElement("script");
        script.id = "seo-jsonld";
        script.type = "application/ld+json";
        document.head.appendChild(script);
      }
      script.textContent = ld;
    } else if (script) {
      script.remove();
    }
  }, [title, description, canonical, imageUrl, type, noindex, ld]);

  return null;
};

// Login, register, dashboards, admin: Google me nahi aane chahiye.
// Sirf un routes par chalta hai jinka apna <Seo /> nahi hai.
const PRIVATE = [
  { prefix: "/login", title: "Login | ORUVYA" },
  { prefix: "/register", title: "Join ORUVYA | Create an account" },
  { prefix: "/profile", title: "My Profile | ORUVYA" },
  { prefix: "/my-bookings", title: "My Bookings | ORUVYA" },
  { prefix: "/vendor/dashboard", title: "Vendor Dashboard | ORUVYA" },
  { prefix: "/admin", title: "Admin | ORUVYA" },
];

export const PrivateRouteSeo = () => {
  const { pathname } = useLocation();
  const match = PRIVATE.find((p) => pathname === p.prefix || pathname.startsWith(`${p.prefix}/`));
  return match ? <Seo noindex title={match.title} /> : null;
};
