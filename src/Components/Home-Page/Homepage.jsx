import { useEffect, useRef, useState } from "react";
import { api, getApiErrorMessage } from "../../api.js";
import TermsConsentSection from "./TermsConsentSection.jsx";
import "./Homepage.css";

const MAX_PASSPORT_PHOTO_SIZE = 1.5 * 1024 * 1024;
const PASSPORT_PHOTO_SIZE_ERROR = "Photo must be 1.5 MB or smaller.";

const getRequestErrorMessage = (error) => {
  if (error.response?.data?.code || error.response?.data?.message) {
    return getApiErrorMessage(error, "Unable to submit registration. Please try again.");
  }
  if (error.response?.data?.error) return error.response.data.error;
  if (error.code === "ECONNABORTED") return "The backend request timed out. Please try again.";
  if (!error.response) return "The backend is unavailable. Confirm it is running on port 3001.";
  return "Unable to submit registration. Please try again.";
};

const readPhoto = (photo) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({
      name: photo.name,
      size: photo.size,
      type: photo.type,
      dataUrl: reader.result,
    });
    reader.onerror = reject;
    reader.readAsDataURL(photo);
  });

const validateFullName = (value) => {
  const letterCount = [...value].filter((character) =>
    /\p{L}/u.test(character),
  ).length;

  if (letterCount < 5) return "Please enter at least 5 letters.";
  if (letterCount > 15) return "Name cannot contain more than 15 letters.";
  return "";
};

const validateMobileNumber = (value) =>
  /^\d{10}$/.test(value)
    ? ""
    : "Mobile number must be exactly 10 digits.";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const formatDateForDisplay = (value) => {
  if (!value) return "";
  const [year, month, day] = value.split("-").map(Number);
  return `${String(day).padStart(2, "0")} ${MONTH_NAMES[month - 1]} ${year}`;
};

const calculateAge = (value) => {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const birthDate = new Date(year, month - 1, day);
  if (
    birthDate.getFullYear() !== year ||
    birthDate.getMonth() !== month - 1 ||
    birthDate.getDate() !== day
  ) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (birthDate > today) return null;

  let age = today.getFullYear() - year;
  const birthdayHasNotOccurred =
    today.getMonth() < birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() &&
      today.getDate() < birthDate.getDate());

  return birthdayHasNotOccurred ? age - 1 : age;
};

const formatAge = (value) => {
  const age = calculateAge(value);
  return age === null ? "" : `${age} years`;
};

function CustomDatePicker({ value, onChange, error }) {
  const today = new Date();
  const todayYear = today.getFullYear();
  const currentYear = value ? Number(value.split("-")[0]) : todayYear;
  const currentMonth = value ? Number(value.split("-")[1]) - 1 : today.getMonth();
  const currentDay = value ? Number(value.split("-")[2]) : today.getDate();

  const [isOpen, setIsOpen] = useState(false);
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [selectedDay, setSelectedDay] = useState(currentDay);
  const pickerRef = useRef(null);

  const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
  const firstDay = new Date(selectedYear, selectedMonth, 1).getDay();
  const years = Array.from({ length: todayYear - 1900 + 1 }, (_, index) => todayYear - index);

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  const openCalendar = () => {
    const nextValue = value || `${todayYear}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const [year, month, day] = nextValue.split("-").map(Number);
    setSelectedYear(year);
    setSelectedMonth(month - 1);
    setSelectedDay(day);
    setIsOpen(true);
  };

  const updateMonth = (month) => {
    setSelectedMonth(month);
    const maxDay = new Date(selectedYear, month + 1, 0).getDate();
    if (selectedDay > maxDay) setSelectedDay(maxDay);
  };

  const updateYear = (year) => {
    setSelectedYear(year);
    const maxDay = new Date(year, selectedMonth + 1, 0).getDate();
    if (selectedDay > maxDay) setSelectedDay(maxDay);
  };

  const setDate = () => {
    const date = new Date(selectedYear, selectedMonth, selectedDay);
    if (date > today) return;
    const isoDate = [
      selectedYear,
      String(selectedMonth + 1).padStart(2, "0"),
      String(selectedDay).padStart(2, "0"),
    ].join("-");
    onChange(isoDate);
    setIsOpen(false);
  };

  const calendarDays = [];
  for (let index = 0; index < firstDay; index += 1) calendarDays.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) calendarDays.push(day);

  return (
    <div className="custom-date-picker" ref={pickerRef}>
      <div className="date-display-row">
        <input
          id="date-of-birth"
          type="text"
          value={formatDateForDisplay(value)}
          placeholder="Select date of birth"
          autoComplete="bday"
          readOnly
          aria-invalid={error ? "true" : "false"}
          required
        />
        {value ? (
          <button type="button" className="date-edit-button" onClick={openCalendar}>
            Edit
          </button>
        ) : (
          <button type="button" className="date-calendar-button" onClick={openCalendar} aria-label="Open calendar">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 2v3M17 2v3M3.5 9h17M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
            </svg>
          </button>
        )}
      </div>

      {isOpen && (
        <div className="custom-calendar" role="dialog" aria-label="Choose date of birth">
          <div className="calendar-heading">
            <span>{formatDateForDisplay([
              selectedYear,
              String(selectedMonth + 1).padStart(2, "0"),
              String(selectedDay).padStart(2, "0"),
            ].join("-"))}</span>
          </div>
          <div className="calendar-selectors">
            <label>
              <span>Date</span>
              <select value={selectedDay} onChange={(event) => setSelectedDay(Number(event.target.value))}>
                {Array.from({ length: daysInMonth }, (_, index) => index + 1).map((day) => (
                  <option key={day} value={day}>{day}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Month</span>
              <select value={selectedMonth} onChange={(event) => updateMonth(Number(event.target.value))}>
                {MONTH_NAMES.map((month, index) => (
                  <option key={month} value={index}>{month}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Year</span>
              <select value={selectedYear} onChange={(event) => updateYear(Number(event.target.value))}>
                {years.map((year) => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="calendar-weekdays" aria-hidden="true">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((name) => (
              <span key={name}>{name}</span>
            ))}
          </div>
          <div className="calendar-grid">
            {calendarDays.map((day, index) => {
              if (!day) return <span className="calendar-empty" key={`empty-${index}`} />;
              const date = new Date(selectedYear, selectedMonth, day);
              const isFuture = date > today;
              return (
                <button
                  type="button"
                  key={day}
                  className={day === selectedDay ? "calendar-day selected" : "calendar-day"}
                  onClick={() => setSelectedDay(day)}
                  disabled={isFuture}
                >
                  {day}
                </button>
              );
            })}
          </div>
          <button type="button" className="calendar-set-button" onClick={setDate}>
            SET DATE
          </button>
        </div>
      )}
    </div>
  );
}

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
  const [fieldErrors, setFieldErrors] = useState({});
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [termsError, setTermsError] = useState("");
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  useEffect(() => {
    if (!showSuccessModal) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setShowSuccessModal(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.body.style.overflow = previousOverflow;
    };
  }, [showSuccessModal]);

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
      current.type === "error-message" && fieldErrors[field] === current.text
        ? { text: "", type: "" }
        : current,
    );
  };
  useEffect(() => {
    const playingRoleInput = document.querySelector("#playing-role");
    const battingField = document.querySelector("#batting-field");
    const bowlingField = document.querySelector("#bowling-field");
    const battingStyleInput = document.querySelector("#batting-style");
    const bowlingStyleInput = document.querySelector("#bowling-style");

    if (
      playingRoleInput &&
      battingField &&
      bowlingField &&
      battingStyleInput &&
      bowlingStyleInput
    ) {
      const updatePlayingRoleFields = () => {
        const role = playingRoleInput.value;
        const showBatting = role === "batting" || role === "all-rounder";
        const showBowling = role === "bowling" || role === "all-rounder";

        battingField.hidden = !showBatting;
        bowlingField.hidden = !showBowling;
        battingStyleInput.disabled = !showBatting;
        bowlingStyleInput.disabled = !showBowling;
        battingStyleInput.required = showBatting;
        bowlingStyleInput.required = showBowling;

        if (!showBatting) {
          battingStyleInput.value = "";
        }

        if (!showBowling) {
          bowlingStyleInput.value = "";
        }
      };

      playingRoleInput.addEventListener("change", updatePlayingRoleFields);
      updatePlayingRoleFields();
    }

    const enrollmentForm = document.querySelector("#enrollment-form");
    const passportPhotoInput = document.querySelector("#passport-photo");
    if (enrollmentForm && passportPhotoInput) {
      passportPhotoInput.addEventListener("change", () => {
        const photo = passportPhotoInput.files[0];

        if (photo && photo.size > MAX_PASSPORT_PHOTO_SIZE) {
          passportPhotoInput.setCustomValidity(
            PASSPORT_PHOTO_SIZE_ERROR,
          );
          setFieldErrors({ passportPhoto: PASSPORT_PHOTO_SIZE_ERROR });
          setFormMessage({ text: PASSPORT_PHOTO_SIZE_ERROR, type: "error-message" });
          return;
        }

        passportPhotoInput.setCustomValidity("");
        setFieldErrors((current) => {
          const next = { ...current };
          delete next.passportPhoto;
          return next;
        });
        setFormMessage((current) =>
          current.text === PASSPORT_PHOTO_SIZE_ERROR
            ? { text: "", type: "" }
            : current,
        );
      });

    }
  }, []);

  useEffect(() => {
    const battingField = document.querySelector("#batting-field");
    const bowlingField = document.querySelector("#bowling-field");
    const battingStyleInput = document.querySelector("#batting-style");
    const bowlingStyleInput = document.querySelector("#bowling-style");
    if (!battingField || !bowlingField || !battingStyleInput || !bowlingStyleInput) return;
    const showBatting = playingRole === "batting" || playingRole === "all-rounder";
    const showBowling = playingRole === "bowling" || playingRole === "all-rounder";
    battingField.hidden = !showBatting;
    bowlingField.hidden = !showBowling;
    battingStyleInput.disabled = !showBatting;
    bowlingStyleInput.disabled = !showBowling;
  }, [playingRole]);

  const submitRegistration = async (event) => {
    event.preventDefault();
    if (submitting) return;
    const enrollmentForm = event.currentTarget;
    const fullNameInput = enrollmentForm.querySelector("#full-name");
    const nameError = validateFullName(fullNameInput.value);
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

    const requiredFields = [
      ["village", "Please select your village."],
      ["playingRole", "Please select your playing role."],
      ["jerseySize", "Please select your jersey size."],
      ["passportPhoto", "Please choose a passport size photo."],
    ];
    for (const [name, message] of requiredFields) {
      const control = enrollmentForm.elements[name];
      if (!control || !control.value) {
        setSubmissionError(name, message);
        return;
      }
    }

    const passportPhotoInput = enrollmentForm.querySelector("#passport-photo");
    const passportPhoto = passportPhotoInput?.files[0];
    if (passportPhoto && passportPhoto.size > MAX_PASSPORT_PHOTO_SIZE) {
      passportPhotoInput.setCustomValidity(PASSPORT_PHOTO_SIZE_ERROR);
      setSubmissionError("passportPhoto", PASSPORT_PHOTO_SIZE_ERROR);
      return;
    }
    passportPhotoInput?.setCustomValidity("");

    const playingRole = enrollmentForm.elements.playingRole.value;
    if (playingRole === "batting" && !enrollmentForm.elements.battingStyle.value) {
      setSubmissionError("battingStyle", "Please select your batting style.");
      return;
    }
    if (playingRole === "bowling" && !enrollmentForm.elements.bowlingStyle.value) {
      setSubmissionError("bowlingStyle", "Please select your bowling style.");
      return;
    }
    if (
      playingRole === "all-rounder" &&
      (!enrollmentForm.elements.battingStyle.value || !enrollmentForm.elements.bowlingStyle.value)
    ) {
      const message = "Please select your batting and bowling styles.";
      setSubmissionError("battingStyle", message);
      return;
    }
    if (!termsAccepted) {
      const message = "Please accept the Terms & Conditions before submitting your registration.";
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
        battingStyle: playingRole === "batting" || playingRole === "all-rounder"
          ? battingStyle
          : "",
        bowlingStyle: playingRole === "bowling" || playingRole === "all-rounder"
          ? bowlingStyle
          : "",
        termsAccepted,
      };
      const photo = enrollmentForm.querySelector("#passport-photo").files[0];
      formData.passportPhoto = photo ? await readPhoto(photo) : null;
      const { data: created } = await api.post("/api/registrations", formData);
      if (!created.registration?._id) {
        throw new Error("The saved registration response is incomplete. Please try again.");
      }
      setFormMessage({ text: "Registration successful", type: "success-message" });
      enrollmentForm.reset();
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
      setTermsAccepted(false);
      setTermsError("");
      setShowSuccessModal(true);
    } catch (error) {
      const registrationConflict =
        error.response?.status === 409 &&
        error.config?.url?.endsWith("/api/registrations");
      const message = registrationConflict
        ? getApiErrorMessage(error, "This mobile number already has a registration.")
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
    }
    finally { setSubmitting(false); }
  };

  return (
    <>
      <main>
        <section className="hero" id="home" aria-labelledby="hero-title">
          <h1 id="hero-title">Player Enrollment Form</h1>
          <form className="enrollment-form" id="enrollment-form" onSubmit={submitRegistration} noValidate>
            <div className="form-field">
              <label htmlFor="full-name">Full Name</label>
              <input
                id="full-name"
                name="fullName"
                placeholder="Enter your full name..."
                type="text"
                autoComplete="name"
                value={fullName}
                aria-describedby="full-name-error"
                aria-invalid={fullNameError ? "true" : "false"}
                onChange={(event) => {
                  const value = event.target.value;
                  setFullName(value);
                  setFullNameError("");
                  clearFieldError("fullName");
                }}
              />
              {fullNameError && (
                <span id="full-name-error" className="field-error" role="alert">
                  {fullNameError}
                </span>
              )}
            </div>
            <div className="form-field">
              <label htmlFor="mobile-number">Mobile Number</label>
              <input
                id="mobile-number"
                name="mobileNumber"
                placeholder="Enter your mobile number..."
                type="tel"
                autoComplete="tel"
                inputMode="numeric"
                value={mobileNumber}
                aria-describedby="mobile-number-error"
                aria-invalid={mobileNumberError ? "true" : "false"}
                onChange={(event) => {
                  const value = event.target.value.replace(/\D/g, "");
                  setMobileNumber(value);
                  setMobileNumberError("");
                  clearFieldError("mobileNumber");
                }}
                required
              />
              {mobileNumberError && (
                <span id="mobile-number-error" className="field-error" role="alert">
                  {mobileNumberError}
                </span>
              )}
            </div>
            <div className="form-row">
              <div className="form-field">
                <label htmlFor="date-of-birth">D.O.B</label>
                <CustomDatePicker
                  value={dateOfBirth}
                  error={fieldErrors.dateOfBirth || dateOfBirthError}
                  onChange={(value) => {
                    setDateOfBirth(value);
                    setDateOfBirthError("");
                    clearFieldError("dateOfBirth");
                  }}
                />
                <input type="hidden" name="dateOfBirth" value={dateOfBirth} />
                {dateOfBirthError && (
                  <span className="field-error" role="alert">
                    {dateOfBirthError}
                  </span>
                )}
              </div>
              <div className="form-field">
                <label htmlFor="age">Age</label>
                <input
                  id="age"
                  name="age"
                  type="text"
                  placeholder="Auto calculated"
                  value={formatAge(dateOfBirth)}
                  readOnly
                  aria-describedby="age-help"
                />
                <span id="age-help" className="field-help">
                  Calculated from your date of birth
                </span>
              </div>
            </div>
            <div className="form-field">
              <label htmlFor="village">Village</label>
              <select
                id="village"
                name="village"
                autoComplete="address-level2"
                value={village}
                aria-invalid={fieldErrors.village ? "true" : "false"}
                onChange={(event) => {
                  setVillage(event.target.value);
                  if (event.target.value) clearFieldError("village");
                }}
                required
              >
                <option value="" disabled>
                  Select your village
                </option>
                <option value="Parsurampur">Parsurampur</option>
                <option value="Bentapada">Bentapada</option>
                <option value="Balipada">Balipada</option>
                <option value="Manapur">Manapur</option>
                <option value="Kulagada">Kulagada</option>
                <option value="Karikol">Karikol</option>
                <option value="Haridagahira">Haridagahira</option>
              </select>
              {fieldErrors.village && (
                <span className="field-error" role="alert">{fieldErrors.village}</span>
              )}
            </div>
            <div className="form-field">
              <label htmlFor="playing-role">Playing Role</label>
              <select
                id="playing-role"
                name="playingRole"
                value={playingRole}
                aria-invalid={fieldErrors.playingRole ? "true" : "false"}
                onChange={(event) => {
                  const value = event.target.value;
                  setPlayingRole(value);
                  if (value !== "batting" && value !== "all-rounder") setBattingStyle("");
                  if (value !== "bowling" && value !== "all-rounder") setBowlingStyle("");
                  if (value) clearFieldError("playingRole");
                }}
                required
              >
                <option value="" disabled>
                  Select your playing role
                </option>
                <option value="batting">Batting</option>
                <option value="bowling">Bowling</option>
                <option value="all-rounder">All-rounder</option>
              </select>
              {fieldErrors.playingRole && (
                <span className="field-error" role="alert">{fieldErrors.playingRole}</span>
              )}
            </div>
            <div className="form-field">
              <label htmlFor="jersey-size">Jersey Size</label>
              <select
                id="jersey-size"
                name="jerseySize"
                value={jerseySize}
                aria-invalid={fieldErrors.jerseySize ? "true" : "false"}
                onChange={(event) => {
                  setJerseySize(event.target.value);
                  if (event.target.value) clearFieldError("jerseySize");
                }}
                required
              >
                <option value="" disabled>
                  Select your jersey size
                </option>
                <option value="s">S - (38)</option>
                <option value="m">M - (40)</option>
                <option value="l">L - (42)</option>
                <option value="xl">XL - (44)</option>
                <option value="xxl">XXL - (48)</option>
              </select>
              {fieldErrors.jerseySize && (
                <span className="field-error" role="alert">{fieldErrors.jerseySize}</span>
              )}
            </div>
            <div className="form-field" id="batting-field" hidden>
              <label htmlFor="batting-style">Batting</label>
              <select
                id="batting-style"
                name="battingStyle"
                value={battingStyle}
                aria-invalid={fieldErrors.battingStyle ? "true" : "false"}
                onChange={(event) => {
                  setBattingStyle(event.target.value);
                  if (event.target.value) clearFieldError("battingStyle");
                }}
                disabled
              >
                <option value="" disabled>
                  Select batting style
                </option>
                <option value="right-hand">Right-hand</option>
                <option value="left-hand">Left-hand</option>
              </select>
              {fieldErrors.battingStyle && (
                <span className="field-error" role="alert">{fieldErrors.battingStyle}</span>
              )}
            </div>
            <div className="form-field" id="bowling-field" hidden>
              <label htmlFor="bowling-style">Bowling</label>
              <select
                id="bowling-style"
                name="bowlingStyle"
                value={bowlingStyle}
                aria-invalid={fieldErrors.bowlingStyle ? "true" : "false"}
                onChange={(event) => {
                  setBowlingStyle(event.target.value);
                  if (event.target.value) clearFieldError("bowlingStyle");
                }}
                disabled
              >
                <option value="" disabled>
                  Select bowling style
                </option>
                <option value="right-hand">Right-hand</option>
                <option value="left-hand">Left-hand</option>
              </select>
              {fieldErrors.bowlingStyle && (
                <span className="field-error" role="alert">{fieldErrors.bowlingStyle}</span>
              )}
            </div>
            <div className="form-field">
              <label htmlFor="passport-photo">Passport Size Photo</label>
              <input
                id="passport-photo"
                name="passportPhoto"
                type="file"
                accept="image/*"
                aria-invalid={fieldErrors.passportPhoto ? "true" : "false"}
                required
              />
              <span className="field-help">Maximum file size: 1.5 MB</span>
              {fieldErrors.passportPhoto && (
                <span className="field-error" role="alert">{fieldErrors.passportPhoto}</span>
              )}
            </div>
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
              >{formMessage.text}</p>
            )}
          </form>
        </section>
      </main>
      {showSuccessModal && (
        <div
          className="registration-success-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowSuccessModal(false);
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
              onClick={() => setShowSuccessModal(false)}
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
      )}
    </>
  );
}
export default HomePage;
