import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { authErrorMessage } from "../lib/authErrors";
import { homeFor } from "../lib/roles";
import { CATEGORIES } from "../lib/format";
import { SERVED_CITIES } from "../lib/serviceArea";
import "../style/Register.css";
import "../style/Common.css";

export const Register = () => {
  const navigate = useNavigate();

  const { register } = useAuth();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    role: "customer",
    businessName: "",
    category: CATEGORIES[0],
    city: SERVED_CITIES[0],
    description: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const isVendor = formData.role === "vendor";
    try {
      setLoading(true);
      const { user } = await register({
        email: formData.email.trim(),
        password: formData.password,
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        role: formData.role,
        vendor: isVendor
          ? {
              businessName: formData.businessName,
              category: formData.category,
              city: formData.city,
              description: formData.description,
            }
          : undefined,
      });
      navigate(homeFor(user.role), { replace: true });
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="register-page">

      <div className="register-container">

        <div className="register-card">

          <div className="register-heading">
            <p>JOIN ORUVYA</p>

            <h1>Create Your Account</h1>

            <span>
              Start planning your perfect wedding with ORUVYA.
            </span>
          </div>

          <form onSubmit={handleSubmit}>

            <div className="form-group">
              <label>Full Name</label>

              <input
                type="text"
                name="name"
                placeholder="Enter your full name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-row">

              <div className="form-group">
                <label>Email</label>

                <input
                  type="email"
                  name="email"
                  placeholder="Email address"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Phone</label>

                <input
                  type="tel"
                  name="phone"
                  placeholder="Phone number"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                />
              </div>

            </div>

            <div className="form-group">
              <label>Password</label>

              <input
                type="password"
                name="password"
                placeholder="Create a password (min 6 characters)" minLength={6}
                value={formData.password}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">

              <label>Account Type</label>

              <div className="role-options">

                <label className="role-option">
                  <input
                    type="radio"
                    name="role"
                    value="customer"
                    checked={formData.role === "customer"}
                    onChange={handleChange}
                  />

                  <div>
                    <strong>Customer</strong>
                    <small>
                      Find & book wedding services
                    </small>
                  </div>
                </label>

                <label className="role-option">
                  <input
                    type="radio"
                    name="role"
                    value="vendor"
                    checked={formData.role === "vendor"}
                    onChange={handleChange}
                  />

                  <div>
                    <strong>Vendor</strong>
                    <small>
                      Offer your wedding services
                    </small>
                  </div>
                </label>

              </div>

            </div>

            {formData.role === "vendor" && (
              <div className="vendor-fields">
                <div className="form-group">
                  <label>Business Name</label>
                  <input type="text" name="businessName" placeholder="e.g. Royal Mehndi Art" value={formData.businessName} onChange={handleChange} required />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Service</label>
                    <select name="category" value={formData.category} onChange={handleChange}>
                      {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>City</label>
                    <select name="city" value={formData.city} onChange={handleChange}>
                      {SERVED_CITIES.map((c) => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label>About Your Work</label>
                  <textarea name="description" rows="3" placeholder="Tell customers about your style and experience" value={formData.description} onChange={handleChange} />
                </div>
                <p className="form-info">ORUVYA is currently live only in Lucknow, so vendors can join from Lucknow for now. Your profile goes live after admin approval. You can add photos and packages from your dashboard. Booking alerts are sent to your phone number on WhatsApp.</p>
              </div>
            )}

            {error && <p className="form-error">{error}</p>}

            <button type="submit" className="register-btn" disabled={loading}>
              {loading ? "Creating account…" : "Create Account"}
            </button>

          </form>

          <p className="login-link">
            Already have an account?{" "}
            <Link to="/login">Login</Link>
          </p>

        </div>

      </div>

    </main>
  );
};