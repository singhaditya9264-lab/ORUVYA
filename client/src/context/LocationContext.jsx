import { createContext, useContext, useEffect, useMemo, useState } from "react";

const KEY = "oruvya.location.v2";
const FRESH_MS = 30 * 60 * 1000; // 30 min tak purani location chalegi, phir dobara detect
const GEO_TIMEOUT_MS = 6000;

const LocationContext = createContext(null);

const loadSaved = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    if (v && Number.isFinite(v.lat) && Number.isFinite(v.lng) && Date.now() - v.savedAt < FRESH_MS) return v;
  } catch {
    /* storage khaali ya blocked */
  }
  return null;
};

const save = (lat, lng) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ lat, lng, savedAt: Date.now() }));
  } catch {
    /* ignore */
  }
};

// Visitor ke aate hi browser se location maangta hai (browser permission popup dikhata hai).
// Permission na mile / support na ho / der lage -> coords null, status "unavailable", site normal chalti hai.
export const LocationProvider = ({ children }) => {
  const saved = useState(loadSaved)[0];
  const [state, setState] = useState(
    saved ? { status: "ready", coords: { lat: saved.lat, lng: saved.lng } } : { status: "detecting", coords: null }
  );

  useEffect(() => {
    if (saved) return;
    if (!navigator.geolocation) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState({ status: "unavailable", coords: null });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        // 3 decimal = ~110 m: kaafi hai, exact ghar ka point server ko nahi jaata
        const lat = Number(pos.coords.latitude.toFixed(3));
        const lng = Number(pos.coords.longitude.toFixed(3));
        save(lat, lng);
        setState({ status: "ready", coords: { lat, lng } });
      },
      () => setState({ status: "unavailable", coords: null }),
      { timeout: GEO_TIMEOUT_MS, maximumAge: FRESH_MS }
    );
  }, [saved]);

  const value = useMemo(() => state, [state]);
  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useUserLocation = () => {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error("useUserLocation must be used inside <LocationProvider>");
  return ctx;
};
