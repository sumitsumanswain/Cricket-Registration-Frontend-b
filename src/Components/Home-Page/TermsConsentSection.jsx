import "./TermsConsentSection.css";

function TermsConsentSection({
  accepted,
  onChange,
  error,
  submitting,
}) {
  const visibleError = accepted ? "" : error;

  return (
    <section className="terms-section">
      <div className="terms-disclaimer" tabIndex="0">
        <h3>PLAYER DECLARATION &amp; DISCLAIMER</h3>
        <p>
          I understand that participating in cricket matches and tournaments may
          involve physical risks, injuries, accidents, or other health-related
          issues.
        </p>
        <p>
          I confirm that I am voluntarily participating in this tournament and
          that I am responsible for informing the organizers about any existing
          medical conditions or health concerns that may affect my participation.
        </p>
        <p>
          I understand that the tournament organizers and club are not responsible
          for ordinary sporting risks or injuries arising from participation,
          except to the extent liability cannot legally be excluded, including
          liability arising from negligence or other legal obligations.
        </p>
        <p>
          I confirm that I have read and understood these Terms &amp; Conditions
          and agree to follow the tournament rules and instructions.
        </p>
        <p>I am submitting this registration voluntarily and with my consent.</p>
      </div>

      <label className="terms-consent">
        <input
          id="terms-accepted"
          name="termsAccepted"
          type="checkbox"
          checked={accepted}
          aria-invalid={visibleError ? "true" : "false"}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span>I have read and agree to all the Terms &amp; Conditions.</span>
      </label>
      {visibleError && (
        <span id="terms-checkbox-error" className="field-error" role="alert">
          {visibleError}
        </span>
      )}

      <button
        className="submit-button terms-submit-button"
        type="submit"
        disabled={!accepted || submitting}
      >
        {submitting ? "Submitting…" : "Submit Registration"}
      </button>
    </section>
  );
}

export default TermsConsentSection;
