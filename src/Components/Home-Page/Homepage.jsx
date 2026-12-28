import { useState } from "react";
import { api, getApiErrorMessage } from "../../api.js";
import TermsConsentSection from "./TermsConsentSection.jsx";
import PersonalDetails from "./components/PersonalDetails.jsx";
import CricketDetails from "./components/CricketDetails.jsx";
import PlayerPhotoUpload from "./components/PlayerPhotoUpload.jsx";
import RegistrationSuccessModal from "./components/RegistrationSuccessModal.jsx";
import {
  calculateAge,
  formatAge,
  getRequestErrorMessage,
  MAX_PASSPORT_PHOTO_SIZE,
  PASSPORT_PHOTO_SIZE_ERROR,
  readPhoto,
  validateFullName,
  validateMobileNumber,
} from "./utils/homepageUtils.js";
import "./Homepage.css";

function HomePage() {
  const [submitting, setSubmitting] = useState(false);
  const [formMessage, setFormMessage] = useState({ text: "", type: "" });
  const [fullName, setFullName] = useState("");
  const [fullNameError, setFullNameError] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [mobileNumberError, setMobileNumberError] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [dateOfBirthError, setDateOfBirthError] = useState("");
  const [village, setVillage] = useState("");
  const [playingRole, setPlayingRole] = useState("");
  const [jerseySize, setJerseySize] = useState("");
  const [battingStyle, setBattingStyle] = useState("");
  const [bowlingStyle, setBowlingStyle] = useState("");
  const [passportPhoto, setPassportPhoto] = useState(null);
  const [photoResetKey, setPhotoResetKey] = useState(0);
  const [fieldErrors, setFieldErrors] = useState({});
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [termsError, setTermsError] = useState("");
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const setSubmissionError = (field, message) => {
    setFieldErrors({ [field]: message });
    setFormMessage({ text: message, type: "error-message" });
  };

  const clearFieldError = (field) => {
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    setFormMessage((current) =>
      current.type === "error-message" &&
      fieldErrors[field] === current.text
        ? { text: "", type: "" }
        : current,
    );
  };

  const handlePlayingRoleChange = (value) => {
    setPlayingRole(value);
    if (value !== "batting" && value !== "all-rounder") setBattingStyle("");
    if (value !== "bowling" && value !== "all-rounder") setBowlingStyle("");
    if (value) clearFieldError("playingRole");
  };

  const handlePhotoChange = (photo, message) => {
    setPassportPhoto(photo);
    if (message) setSubmissionError("passportPhoto", message);
    else clearFieldError("passportPhoto");
  };

  const submitRegistration = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const nameError = validateFullName(fullName);
    const mobileError = validateMobileNumber(mobileNumber);
    setFullNameError(nameError);
    setMobileNumberError(mobileError);
    if (nameError) {
      setSubmissionError("fullName", nameError);
      return;
    }
    if (mobileError) {
      setSubmissionError("mobileNumber", mobileError);
      return;
    }
    if (!dateOfBirth) {
      const message = "Please select a date of birth.";
      setDateOfBirthError(message);
      setSubmissionError("dateOfBirth", message);
      return;
    }

    const age = calculateAge(dateOfBirth);
    if (age === null) {
      const message = "Please enter a valid date of birth.";
      setDateOfBirthError(message);
      setSubmissionError("dateOfBirth", message);
      return;
    }
    if (age < 15) {
      const message = "Invalid! Minimum age must be 15 years.";
      setDateOfBirthError(message);
      setSubmissionError("dateOfBirth", message);
      return;
    }
    setDateOfBirthError("");

    if (!village) {
      setSubmissionError("village", "Please select your village.");
      return;
    }
    if (!playingRole) {
      setSubmissionError("playingRole", "Please select your playing role.");
      return;
    }
    if (!jerseySize) {
      setSubmissionError("jerseySize", "Please select your jersey size.");
      return;
    }
    if (!passportPhoto) {
      setSubmissionError("passportPhoto", "Please choose a passport size photo.");
      return;
    }
    if (passportPhoto.size > MAX_PASSPORT_PHOTO_SIZE) {
      setSubmissionError("passportPhoto", PASSPORT_PHOTO_SIZE_ERROR);
      return;
    }
    if (playingRole === "batting" && !battingStyle) {
      setSubmissionError("battingStyle", "Please select your batting style.");
      return;
    }
    if (playingRole === "bowling" && !bowlingStyle) {
      setSubmissionError("bowlingStyle", "Please select your bowling style.");
      return;
    }
    if (
      playingRole === "all-rounder" &&
      (!battingStyle || !bowlingStyle)
    ) {
      const message = "Please select your batting and bowling styles.";
      setSubmissionError("battingStyle", message);
      return;
    }
    if (!termsAccepted) {
      const message =
        "Please accept the Terms & Conditions before submitting your registration.";
      setTermsError(message);
      setFieldErrors({ termsAccepted: message });
      setFormMessage({ text: "", type: "" });
      return;
    }

    setTermsError("");
    setFieldErrors({});
    setSubmitting(true);
    setFormMessage({ text: "", type: "" });
    try {
      const formData = {
        fullName: fullName.trim(),
        mobileNumber,
        dateOfBirth,
        age: formatAge(dateOfBirth),
        village,
        playingRole,
        jerseySize,
        battingStyle:
          playingRole === "batting" || playingRole === "all-rounder"
            ? battingStyle
            : "",
        bowlingStyle:
          playingRole === "bowling" || playingRole === "all-rounder"
            ? bowlingStyle
            : "",
        termsAccepted,
        passportPhoto: await readPhoto(passportPhoto),
      };

      const { data: created } = await api.post(
        "/api/registrations",
        formData,
      );
      if (!created.registration?._id) {
        throw new Error(
          "The saved registration response is incomplete. Please try again.",
        );
      }

      setFormMessage({
        text: "Registration successful",
        type: "success-message",
      });
      setFullName("");
      setFullNameError("");
      setMobileNumber("");
      setMobileNumberError("");
      setDateOfBirth("");
      setDateOfBirthError("");
      setVillage("");
      setPlayingRole("");
      setJerseySize("");
      setBattingStyle("");
      setBowlingStyle("");
      setPassportPhoto(null);
      setPhotoResetKey((key) => key + 1);
      setTermsAccepted(false);
      setTermsError("");
      setShowSuccessModal(true);
    } catch (error) {
      const registrationConflict =
        error.response?.status === 409 &&
        error.config?.url?.endsWith("/api/registrations");
      const message = registrationConflict
        ? getApiErrorMessage(
            error,
            "This mobile number already has a registration.",
          )
        : getRequestErrorMessage(error);
      const field = registrationConflict
        ? "mobileNumber"
        : message.toLowerCase().includes("mobile")
          ? "mobileNumber"
          : message.toLowerCase().includes("date of birth")
            ? "dateOfBirth"
            : "";
      if (field) setSubmissionError(field, message);
      else setFormMessage({ text: message, type: "error-message" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <main>
        <section className="hero" id="home" aria-labelledby="hero-title">
          <h1 id="hero-title">Player Enrollment Form</h1>
          <form
            className="enrollment-form"
            id="enrollment-form"
            onSubmit={submitRegistration}
            noValidate
          >
            <PersonalDetails
              fullName={fullName}
              fullNameError={fullNameError}
              mobileNumber={mobileNumber}
              mobileNumberError={mobileNumberError}
              dateOfBirth={dateOfBirth}
              dateOfBirthError={dateOfBirthError}
              village={village}
              fieldErrors={fieldErrors}
              onFullNameChange={(value) => {
                setFullName(value);
                setFullNameError("");
                clearFieldError("fullName");
              }}
              onMobileNumberChange={(value) => {
                setMobileNumber(value);
                setMobileNumberError("");
                clearFieldError("mobileNumber");
              }}
              onDateOfBirthChange={(value) => {
                setDateOfBirth(value);
                setDateOfBirthError("");
                clearFieldError("dateOfBirth");
              }}
              onVillageChange={(value) => {
                setVillage(value);
                if (value) clearFieldError("village");
              }}
            />
            <CricketDetails
              playingRole={playingRole}
              jerseySize={jerseySize}
              battingStyle={battingStyle}
              bowlingStyle={bowlingStyle}
              fieldErrors={fieldErrors}
              onPlayingRoleChange={handlePlayingRoleChange}
              onJerseySizeChange={(value) => {
                setJerseySize(value);
                if (value) clearFieldError("jerseySize");
              }}
              onBattingStyleChange={(value) => {
                setBattingStyle(value);
                if (value) clearFieldError("battingStyle");
              }}
              onBowlingStyleChange={(value) => {
                setBowlingStyle(value);
                if (value) clearFieldError("bowlingStyle");
              }}
            />
            <PlayerPhotoUpload
              fieldErrors={fieldErrors}
              resetKey={photoResetKey}
              onChange={handlePhotoChange}
            />
            <TermsConsentSection
              accepted={termsAccepted}
              error={termsError}
              submitting={submitting}
              onChange={(accepted) => {
                setTermsAccepted(accepted);
                if (accepted) {
                  setTermsError("");
                  clearFieldError("termsAccepted");
                }
              }}
            />
            {formMessage.text && (
              <p
                id="form-message"
                className={`form-message ${formMessage.type}`}
                role="status"
                aria-live="polite"
              >
                {formMessage.text}
              </p>
            )}
          </form>
        </section>
      </main>
      {showSuccessModal && (
        <RegistrationSuccessModal onClose={() => setShowSuccessModal(false)} />
      )}
    </>
  );
}

export default HomePage;
