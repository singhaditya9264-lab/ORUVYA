import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { auth } from "../lib/firebase";
import { useAuth } from "./AuthContext";
import { getNotifications, markAllNotificationsRead, markNotificationRead } from "../api/notificationApi";

const NotificationContext = createContext(null);
// eslint-disable-next-line react-refresh/only-export-components
export const useNotifications = () => useContext(NotificationContext);

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth();
  const userId = user?._id;
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [toast, setToast] = useState(null);

  const load = useCallback(async () => {
    try {
      const { data } = await getNotifications();
      setItems(data.data);
      setUnread(data.unread);
    } catch {
      /* bell stays empty; not critical */
    }
  }, []);

  useEffect(() => {
    if (!userId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setItems([]);
      setUnread(0);
      return;
    }
    load();

    // Real-time channel. `auth` as a function so each (re)connect uses a fresh Firebase token.
    const socket = io(import.meta.env.VITE_SOCKET_URL || "http://localhost:5000", {
      auth: async (cb) => cb({ token: await auth?.currentUser?.getIdToken() }),
    });
    socket.on("notification", (n) => {
      setItems((prev) => [n, ...prev].slice(0, 30));
      setUnread((c) => c + 1);
      setToast(n);
      setTimeout(() => setToast((t) => (t?._id === n._id ? null : t)), 6000);
    });
    return () => socket.disconnect();
  }, [userId, load]);

  const markRead = async (id) => {
    setItems((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    setUnread((c) => Math.max(0, c - 1));
    await markNotificationRead(id).catch(() => {});
  };

  const markAllRead = async () => {
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnread(0);
    await markAllNotificationsRead().catch(() => {});
  };

  return (
    <NotificationContext.Provider value={{ items, unread, markRead, markAllRead, toast, dismissToast: () => setToast(null) }}>
      {children}
    </NotificationContext.Provider>
  );
};
