import { useEffect } from "react";
import "./Contact.css";

function Contact({ isOpen, onClose }) {
  useEffect(() => {
    if (!isOpen) return undefined;

    const closeOnEscape = (event) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", closeOnEscape);
    document.body.classList.add("contact-modal-open");
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.body.classList.remove("contact-modal-open");
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="contact-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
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
          onClick={onClose}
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
            <a
              href="https://my-portfolio-eight-zeta-11.vercel.app"
              target="_blank"
              rel="noreferrer"
            >
              Visit website
            </a>
          </p>
        </div>
      </section>
    </div>
  );
}

export default Contact;
