import { useNotifications } from "../context/NotificationContext";
import "../style/Notifications.css";

// Pop-up shown when a live notification arrives
export const Toast = () => {
  const { toast, dismissToast } = useNotifications();
  if (!toast) return null;
  return (
    <div className="toast" role="status" onClick={dismissToast}>
      <strong>🔔 {toast.title}</strong>
      <span>{toast.body}</span>
    </div>
  );
};
