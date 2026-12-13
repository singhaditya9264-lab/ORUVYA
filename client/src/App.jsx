import { BrowserRouter, Routes, Route } from "react-router-dom";
import { firebaseConfigured } from "./lib/firebase";
import { AuthProvider } from "./context/AuthContext";
import { NotificationProvider } from "./context/NotificationContext";
import { LocationProvider } from "./context/LocationContext";
import { Header } from "./components/Header";
import { Toast } from "./components/Toast";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AssistantWidget } from "./components/AssistantWidget";

import { Home } from "./pages/Home";
import { Vendors } from "./pages/Vendors";
import { VendorDetails } from "./pages/VendorDetails";
import { Login } from "./pages/Login";
import { Register } from "./pages/Register";
import { NotFound } from "./pages/NotFound";
import { MyBookings } from "./pages/customer/MyBookings";
import { VendorDashboard } from "./pages/vendor/VendorDashboard";
import { AdminLayout } from "./pages/admin/AdminLayout";
import { AdminDashboard } from "./pages/admin/AdminDashboard";
import { AdminVendors } from "./pages/admin/AdminVendors";
import { AdminUsers } from "./pages/admin/AdminUsers";
import { AdminBookings } from "./pages/admin/AdminBookings";

function App() {
  if (!firebaseConfigured) {
    return (
      <div style={{ maxWidth: 560, margin: "80px auto", padding: 24, fontFamily: "sans-serif", lineHeight: 1.6 }}>
        <h2>Firebase is not configured</h2>
        <p>Copy <code>client/.env.example</code> to <code>client/.env</code>, fill in your Firebase web app values, then restart <code>npm run dev</code>.</p>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <AuthProvider>
        <NotificationProvider>
         <LocationProvider>
          <Header />
          <Toast />

          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/vendors" element={<Vendors />} />
            <Route path="/vendors/:id" element={<VendorDetails />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            <Route element={<ProtectedRoute roles={["customer"]} />}>
              <Route path="/my-bookings" element={<MyBookings />} />
            </Route>

            <Route element={<ProtectedRoute roles={["vendor"]} />}>
              <Route path="/vendor/dashboard" element={<VendorDashboard />} />
            </Route>

            <Route element={<ProtectedRoute roles={["admin"]} />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminDashboard />} />
                <Route path="vendors" element={<AdminVendors />} />
                <Route path="bookings" element={<AdminBookings />} />
                <Route path="users" element={<AdminUsers />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
          <AssistantWidget />
         </LocationProvider>
        </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
