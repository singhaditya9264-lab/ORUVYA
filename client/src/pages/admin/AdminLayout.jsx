import { NavLink, Outlet } from "react-router-dom";
import "../../style/Common.css";
import "../../style/Dashboard.css";

export const AdminLayout = () => (
  <div className="admin-shell">
    <aside className="admin-side">
      <h4>VIVAHSEVA ADMIN</h4>
      <NavLink to="/admin" end>Dashboard</NavLink>
      <NavLink to="/admin/vendors">Vendors</NavLink>
      <NavLink to="/admin/bookings">Bookings</NavLink>
      <NavLink to="/admin/users">Users</NavLink>
    </aside>
    <div className="admin-main">
      <Outlet />
    </div>
  </div>
);
