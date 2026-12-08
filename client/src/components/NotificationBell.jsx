import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useNotifications } from "../context/NotificationContext";
import { useAuth } from "../context/AuthContext";
import { fmtDateTime } from "../lib/format";
import "../style/Notifications.css";

const targetFor = (role) => ({ vendor: "/vendor/dashboard", admin: "/admin/vendors", customer: "/my-bookings" })[role] || "/";

export const NotificationBell = () => {
  const { user } = useAuth();
  const { items, unread, markRead, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const openItem = (n) => {
    if (!n.isRead) markRead(n._id);
    setOpen(false);
    navigate(targetFor(user.role));
  };

  return (
    <div className="bell" ref={ref}>
      <button className="bell-btn" onClick={() => setOpen((o) => !o)} aria-label="Notifications">
        🔔{unread > 0 && <span className="bell-count">{unread > 9 ? "9+" : unread}</span>}
      </button>

      {open && (
        <div className="bell-panel">
          <div className="bell-head">
            <strong>Notifications</strong>
            {unread > 0 && <button onClick={markAllRead}>Mark all read</button>}
          </div>
          {items.length === 0 ? (
            <p className="bell-empty">You're all caught up.</p>
          ) : (
            <ul>
              {items.map((n) => (
                <li key={n._id} className={n.isRead ? "" : "unread"} onClick={() => openItem(n)}>
                  <strong>{n.title}</strong>
                  <span>{n.body}</span>
                  <small>{fmtDateTime(n.createdAt)}</small>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
