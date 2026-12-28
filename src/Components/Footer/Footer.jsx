import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import Contact from "./Contact.jsx";
import "./Footer.css";

function Footer() {
  const [isContactOpen, setIsContactOpen] = useState(false);
  const { pathname } = useLocation();
  const isDashboardRoute =
    pathname === "/dashboard" || pathname === "/admin/dashboard";

  return (
    <>
      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <img
              className="footer-logo"
              src="/bpl-logo.svg"
              alt="BPL"
              width="48"
              height="48"
            />
            <div>
              <strong>Bentapada Premier League</strong>
              <p>Play with passion. Represent your village.</p>
            </div>
          </div>

          <nav className="footer-nav" aria-label="Footer navigation">
            <a
              href="https://my-portfolio-eiomtcv8y-sumitdev.vercel.app/#home"
              target="_blank"
              rel="noopener noreferrer"
            >
              Portfolio
            </a>
            {isDashboardRoute && (
              <NavLink className="footer-home-link" to="/" end>
                Home
              </NavLink>
            )}
            {!isDashboardRoute && (
              <NavLink to="/admin">Player Dashboard</NavLink>
            )}
            <button type="button" onClick={() => setIsContactOpen(true)}>
              Contact
            </button>
          </nav>

          <p className="footer-copyright">
            © {new Date().getFullYear()} Bentapada Premier League
          </p>
        </div>
      </footer>

      <Contact
        isOpen={isContactOpen}
        onClose={() => setIsContactOpen(false)}
      />
    </>
  );
}

export default Footer;
