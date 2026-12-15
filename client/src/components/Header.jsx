import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { NotificationBell } from "./NotificationBell";
import { homeFor } from "../lib/roles";
import { initials } from "../lib/format";
import "../style/Header.css";

const BRAND = "ORUVYA";
// Logo file client/public/logo.png mein rakho. Naam alag ho to yahin badlo.
// File na mile to logo ki jagah brand ka text dikhega (toota hua image nahi).
const LOGO_SRC = "/logo.png";

const ROLE_LABEL = { admin: "Admin Panel", vendor: "My Dashboard", customer: "My Bookings" };

export const Header = () => {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const close = () => setOpen(false);

  // Esc dabane par mobile menu band
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const handleLogout = async () => {
    close();
    await logout();
    navigate("/");
  };

  const links = (className) => (
    <>
      <NavLink to="/" end className={className} onClick={close}>Home</NavLink>
      <NavLink to="/vendors" className={className} onClick={close}>Vendors</NavLink>
      {user && (
        <NavLink to={homeFor(user.role)} className={className} onClick={close}>
          {ROLE_LABEL[user.role]}
        </NavLink>
      )}
    </>
  );

  return (
    <header className="header">
      <div className="header-bar">
        <NavLink to="/" className="logo" onClick={close} aria-label={`${BRAND} home`}>
          {logoFailed ? (
            <span className="logo-text">{BRAND}</span>
          ) : (
            <img src={LOGO_SRC} alt={BRAND} onError={() => setLogoFailed(true)} />
          )}
        </NavLink>

        <nav className="nav" aria-label="Main">{links()}</nav>

        <div className="header-right">
          {!loading && user && <NotificationBell />}

          <div className="header-buttons">
            {loading ? null : user ? (
              <>
                <NavLink to="/profile" className="header-profile" title="My profile" aria-label="My profile">
                  <span className="avatar">{initials(user.name)}</span>
                  <span className="header-user">{user.name.split(" ")[0]}</span>
                </NavLink>
                <button className="login-btn" onClick={handleLogout}>Logout</button>
              </>
            ) : (
              <>
                <NavLink to="/login" className="login-btn">Login</NavLink>
                <NavLink to="/register" className="login-btn">Register</NavLink>
              </>
            )}
          </div>

          <button
            type="button"
            className={`menu-toggle${open ? " is-open" : ""}`}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((o) => !o)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>

      {/* Mobile / tablet menu */}
      <div id="mobile-menu" className={`mobile-menu${open ? " open" : ""}`}>
        <div className="mobile-menu-inner">
          {links("mobile-link")}

          <div className="mobile-auth">
            {loading ? null : user ? (
              <>
                <NavLink to="/profile" className="mobile-profile" onClick={close}>
                  <span className="avatar">{initials(user.name)}</span>
                  <span className="mobile-user">{user.name.split(" ")[0]} · My Profile</span>
                </NavLink>
                <button className="login-btn" onClick={handleLogout}>Logout</button>
              </>
            ) : (
              <>
                <NavLink to="/login" className="login-btn" onClick={close}>Login</NavLink>
                <NavLink to="/register" className="login-btn" onClick={close}>Register</NavLink>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};