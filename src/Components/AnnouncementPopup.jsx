import { useCallback, useEffect, useRef, useState } from "react";
import "./AnnouncementPopup.css";

const SESSION_KEY = "bpl-attendance-notice-dismissed";
const OPEN_DELAY_MS = 15 * 1000;
const EXIT_DELAY_MS = 240;

function AnnouncementPopup() {
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const closeTimerRef = useRef(null);

  const dismissPopup = useCallback(() => {
    if (isClosing) return;
    setIsClosing(true);
    try {
      sessionStorage.setItem(SESSION_KEY, "true");
    } catch {
      // The popup will still remain dismissed in the current React session.
    }
    closeTimerRef.current = window.setTimeout(() => {
      setIsOpen(false);
      setIsClosing(false);
    }, EXIT_DELAY_MS);
  }, [isClosing]);

  useEffect(() => {
    const dismissed = (() => {
      try {
        return sessionStorage.getItem(SESSION_KEY) === "true";
      } catch {
        return false;
      }
    })();
    if (dismissed) return undefined;

    const timer = window.setTimeout(() => {
      setIsOpen(true);
    }, OPEN_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        dismissPopup();
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [dismissPopup, isOpen]);

  useEffect(() => () => {
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
  }, []);

  if (!isOpen) return null;

  return (
    <div className={`announcement-overlay${isClosing ? " is-closing" : ""}`}>
      <section
        ref={dialogRef}
        className="announcement-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="attendance-notice-title"
        aria-describedby="attendance-notice-description"
      >
        <button
          ref={closeButtonRef}
          type="button"
          className="announcement-close"
          aria-label="Close official player notice"
          onClick={dismissPopup}
        >
          <span aria-hidden="true">×</span>
        </button>

        <header className="announcement-header">
          <div className="attention-heading">
            <span className="attention-indicator" aria-hidden="true" />
            <h2 id="attendance-notice-title">⚠️ ATTENTION</h2>
          </div>
          <div className="announcement-rule" aria-hidden="true" />
        </header>

        <div className="announcement-body" id="attendance-notice-description">
          <p className="announcement-kicker">IMPORTANT NOTICE FOR ALL PLAYERS</p>
          <p>
            All players registered with the BPL Association are required to maintain a minimum of{" "}
            <strong>80% MATCH ATTENDANCE</strong>.
          </p>
          <p>
            Every player must be available and participate in at least{" "}
            <strong>80% of the scheduled matches</strong>.
          </p>
          <p>
            Any player who fails to maintain the mandatory 80% match attendance requirement will be
            subject to a <strong>fine</strong>.
          </p>
          <div className="announcement-important">
            <span>IMPORTANT:</span>
            <p>
              The fine amount and applicable penalty will be decided exclusively by the BPL Association.
            </p>
          </div>
          <p className="announcement-advice">
            All players are strictly advised to follow these attendance rules and cooperate with the association.
          </p>
        </div>

        <footer className="announcement-footer">
          <button type="button" className="announcement-understand" onClick={dismissPopup}>
            I UNDERSTAND
          </button>
          <p>BPL ASSOCIATION <span>|</span> OFFICIAL PLAYER NOTICE</p>
        </footer>
      </section>
    </div>
  );
}

export default AnnouncementPopup;
