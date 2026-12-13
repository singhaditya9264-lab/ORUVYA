import { Link } from "react-router-dom";
import { LANDING_PAGES } from "../lib/seo";
import "../style/Footer.css";

export const Footer = () => (
  <footer className="site-footer">
    <div className="footer-grid">
      <div className="footer-brand">
        <h3>ORUVYA</h3>
        <p>One place for every celebration. Find and book trusted wedding and event professionals in Lucknow.</p>
      </div>

      <nav aria-label="Services">
        <h4>Services in Lucknow</h4>
        <ul>
          {LANDING_PAGES.map((l) => (
            <li key={l.path}><Link to={l.path}>{l.label}</Link></li>
          ))}
          <li className="soon">Decor &amp; Tent (coming soon)</li>
        </ul>
      </nav>

      <nav aria-label="Company">
        <h4>ORUVYA</h4>
        <ul>
          <li><Link to="/vendors">All vendors</Link></li>
          <li><Link to="/register">Join as a vendor</Link></li>
          <li><Link to="/login">Login</Link></li>
        </ul>
      </nav>
    </div>
    <p className="footer-copy">© {new Date().getFullYear()} ORUVYA. All rights reserved.</p>
  </footer>
);
