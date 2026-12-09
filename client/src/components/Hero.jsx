import { Link } from "react-router-dom";
import "../style/Hero.css";

const BRAND = "ORUVYA"; // naam badalna ho to yahin badlo

const icon = (children) => (
  <svg viewBox="0 0 32 32" width="38" height="38" fill="none" stroke="currentColor"
       strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

const services = [
  {
    label: "Professional Photographers",
    to: "/vendors?category=Photographer",
    icon: icon(<>
      <path d="M5 11h4l2-3h10l2 3h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V12a1 1 0 0 1 1-1z" />
      <circle cx="16" cy="18" r="5" />
    </>),
  },
  {
    label: "Makeup Artists",
    to: "/vendors?category=Makeup%20Artist",
    icon: icon(<>
      <path d="M27 5 14 18" />
      <path d="M14 18c-4-1-7 1-7 5 0 2-1 3-2 4 6 1 12-1 11-7z" />
    </>),
  },
  {
    label: "Mehndi Artists",
    to: "/vendors?category=Mehndi%20Artist",
    icon: icon(<>
      <path d="M10 27c-3-3-5-6-5-9l2-4c.8-1 2-.5 2 .8V19" />
      <path d="M9 19V9a1.5 1.5 0 0 1 3 0v8" />
      <path d="M12 17V6a1.5 1.5 0 0 1 3 0v11" />
      <path d="M15 17V7a1.5 1.5 0 0 1 3 0v11" />
      <path d="M18 18v-7a1.5 1.5 0 0 1 3 0v9c0 4-3 7-6 7h-5" />
    </>),
  },
  {
    label: "Decor & Tent",
    soon: true,
    icon: icon(<>
      <path d="M16 3v4M5 14l11-7 11 7" />
      <path d="M5 14q2.75 3 5.5 0t5.5 0 5.5 0 5.5 0" />
      <path d="M7 16v9M25 16v9M16 16v9M3 25h26" />
    </>),
  },
  {
    label: "More Services",
    soon: true,
    icon: icon(<>
      <rect x="5" y="12" width="22" height="6" rx="1" />
      <path d="M7 18v9h18v-9M16 12v15" />
      <path d="M16 12c-3-1-6-2-6-5a3 3 0 0 1 6 0M16 12c3-1 6-2 6-5a3 3 0 0 0-6 0" />
    </>),
  },
];

export const Hero = () => (
  <section className="hero">
    <div className="hero-content">
      <p className="hero-small">WELCOME TO {BRAND}</p>

      <h1>
        Your Wedding.
        <br />
        Everything Booked in One Place.
      </h1>

      <p className="hero-description">
        Discover trusted wedding service providers, compare packages, check
        availability and make your wedding arrangements easier.
      </p>

      <div className="hero-buttons">
        <Link to="/vendors" className="primary-btn">
          Explore Vendors <span aria-hidden="true">→</span>
        </Link>
        <Link to="/register" className="secondary-btn">
          Join {BRAND}
        </Link>
      </div>
    </div>

    <ul className="hero-services">
      {services.map((s) => (
        <li key={s.label}>
          {s.to ? (
            <Link to={s.to} className="hero-service">
              {s.icon}
              <span>{s.label}</span>
            </Link>
          ) : (
            <div className="hero-service is-soon">
              {s.icon}
              <span>
                {s.label}
                <small>Coming soon</small>
              </span>
            </div>
          )}
        </li>
      ))}
    </ul>
  </section>
);