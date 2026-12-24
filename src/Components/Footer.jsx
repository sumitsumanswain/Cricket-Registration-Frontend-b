import { useEffect, useState } from "react";
import "./Footer.css";

function Footer() {
  const [isContactOpen, setIsContactOpen] = useState(false);
  const websiteUrl =
    "https://my-portfolio-eight-zeta-11.vercel.app";

  useEffect(() => {
    if (!isContactOpen) return undefined;

    const closeOnEscape = (event) => {
      if (event.key === "Escape") setIsContactOpen(false);
    };

    document.addEventListener("keydown", closeOnEscape);
    document.body.classList.add("contact-modal-open");
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.body.classList.remove("contact-modal-open");
    };
  }, [isContactOpen]);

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

      {isContactOpen && (
        <div
          className="contact-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsContactOpen(false);
          }}
        >
          <section
            className="contact-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-modal-title"
          >
            <button
              type="button"
              className="contact-modal-close"
              aria-label="Close contact details"
              onClick={() => setIsContactOpen(false)}
            >
              ×
            </button>
            <h2 id="contact-modal-title">Contact Us</h2>
            <div className="contact-details">
              <p>
                <span>Phone</span>
                <a href="tel:+917978697327">+91 7978697327</a>
              </p>
              <p>
                <span>Email</span>
                <a href="mailto:sumanswain1010@gmail.com">sumanswain1010@gmail.com</a>
              </p>
              <p>
                <span>Website</span>
                <a href={websiteUrl} target="_blank" rel="noreferrer">
                  Visit website
                </a>
              </p>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

export default Footer;
