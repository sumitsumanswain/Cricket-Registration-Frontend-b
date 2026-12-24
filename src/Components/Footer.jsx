import { useState } from "react";
import Contact from "./Contact.jsx";
import "./Footer.css";

function Footer() {
  const [isContactOpen, setIsContactOpen] = useState(false);

  return (
    <>
      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <span className="footer-logo">BPL</span>
            <div>
              <strong>Bentapada Premier League</strong>
              <p>Play with passion. Represent your village.</p>
            </div>
          </div>

          <nav className="footer-nav" aria-label="Footer navigation">
            <a href="#enrollment-form">Register</a>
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
