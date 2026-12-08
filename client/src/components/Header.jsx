import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { NotificationBell } from "./NotificationBell";
import { homeFor } from "../lib/roles";
import "../style/Header.css";

const ROLE_LABEL = { admin: "Admin Panel", vendor: "My Dashboard", customer: "My Bookings" };

export const Header = () => {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <header className="header">
      <div className="logo">
        <NavLink to="/">VivahSeva</NavLink>
      </div>

      <nav className="nav">
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/vendors">Vendors</NavLink>
        {user && <NavLink to={homeFor(user.role)}>{ROLE_LABEL[user.role]}</NavLink>}
      </nav>

      <div className="header-buttons">
        {loading ? null : user ? (
          <>
            <NotificationBell />
            <span className="header-user">{user.name.split(" ")[0]}</span>
            <button className="login-btn" onClick={handleLogout}>Logout</button>
          </>
        ) : (
          <>
            <NavLink to="/login" className="login-btn">Login</NavLink>
            <NavLink to="/register" className="login-btn">Register</NavLink>
          </>
        )}
      </div>
    </header>
  );
};
