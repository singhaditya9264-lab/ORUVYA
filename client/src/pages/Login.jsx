import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { authErrorMessage } from "../lib/authErrors";
import { homeFor } from "../lib/roles";
import "../style/Login.css";
import "../style/Common.css";

export const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, resetPassword } = useAuth();

  const [formData, setFormData] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    try {
      setLoading(true);
      const { user } = await login(formData.email.trim(), formData.password);
      navigate(location.state?.from || homeFor(user.role), { replace: true });
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    setError("");
    if (!formData.email) return setError("Enter your email above first, then click 'Forgot password'.");
    try {
      await resetPassword(formData.email.trim());
      setInfo("Password reset email sent. Check your inbox.");
    } catch (err) {
      setError(authErrorMessage(err));
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-container">
        <div className="auth-info">
          <p>WELCOME BACK</p>
          <h1>Your Wedding<br />Journey Continues.</h1>
          <span>Login to manage your wedding services, bookings and enquiries with VivahSeva.</span>
        </div>

        <div className="auth-card">
          <h2>Login</h2>
          <p className="auth-subtitle">Login to your VivahSeva account</p>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Email Address</label>
              <input type="email" name="email" placeholder="Enter your email" value={formData.email} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input type="password" name="password" placeholder="Enter your password" value={formData.password} onChange={handleChange} required />
            </div>

            {error && <p className="form-error">{error}</p>}
            {info && <p className="form-info">{info}</p>}

            <button type="submit" className="auth-btn" disabled={loading}>{loading ? "Logging in…" : "Login"}</button>
            <button type="button" className="link-btn" onClick={handleReset}>Forgot password?</button>
          </form>

          <p className="auth-switch">Don't have an account? <Link to="/register">Create Account</Link></p>
        </div>
      </div>
    </main>
  );
};
