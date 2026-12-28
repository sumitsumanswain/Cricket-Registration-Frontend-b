import { useEffect } from "react";
import "./RegistrationSuccessModal.css";

function RegistrationSuccessModal({ onClose }) {
  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === "Escape") onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return (
    <div
      className="registration-success-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="registration-success-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="registration-success-title"
        aria-describedby="registration-success-message"
      >
        <button
          type="button"
          className="registration-success-close"
          aria-label="Close registration confirmation"
          onClick={onClose}
        >
          ×
 </button>
        <div className="registration-success-icon" aria-hidden="true">
          <span>✓</span>
        </div>
        <h2 id="registration-success-title">Thank you! Registration successful</h2>
        <p id="registration-success-message">
          When you get selected, you’ll receive a selection notification.
        </p>
      </section>
    </div>
  );
}

export default RegistrationSuccessModal;
