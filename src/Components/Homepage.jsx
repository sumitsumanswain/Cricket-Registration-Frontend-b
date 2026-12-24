import { useEffect, useRef, useState } from "react";
import { api, getApiErrorMessage } from "../api.js";
import TermsConsentSection from "./TermsConsentSection.jsx";
import "./Homepage.css";

const RAZORPAY_SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";
let razorpayLoader;

const loadRazorpay = () => {
  if (window.Razorpay) return Promise.resolve();
  if (razorpayLoader) return razorpayLoader;

  razorpayLoader = new Promise((resolve, reject) => {
    const existingScript = document.querySelector(`script[src="${RAZORPAY_SCRIPT}"]`);
    const script = existingScript || document.createElement("script");
    const handleLoad = () => resolve();
    const handleError = () => reject(new Error("Unable to load secure payment checkout."));
    script.addEventListener("load", handleLoad, { once: true });
    script.addEventListener("error", handleError, { once: true });
    if (!existingScript) {
      script.src = RAZORPAY_SCRIPT;
      script.async = true;
      document.body.appendChild(script);
    }
  }).catch((error) => {
    razorpayLoader = undefined;
    throw error;
  });

  return razorpayLoader;
};

const getRequestErrorMessage = (error) => {
  if (error.response?.data?.code || error.response?.data?.message) {
    return getApiErrorMessage(error, "Unable to submit registration. Please try again.");
  }
  if (error.response?.data?.error) return error.response.data.error;
  if (error.code === "ECONNABORTED") return "The backend request timed out. Please try again.";
  if (!error.response) return "The backend is unavailable. Confirm it is running on port 3001.";
  return "Unable to submit registration. Please try again.";
};

const validatePaymentOrder = (order, expectedRegistrationId) => {
  if (!order?.keyId || !order.orderId || !order.registrationId) {
    throw new Error("The payment order response is incomplete. Please try again.");
  }
  if (order.registrationId !== expectedRegistrationId) {
    throw new Error("The payment order is linked to a different registration.");
  }
  if (order.amount !== 10000 || order.currency !== "INR") {
    throw new Error("The payment amount or currency is invalid. Please try again.");
  }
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
  const [pendingRegistrationId, setPendingRegistrationId] = useState("");
  const [formMessage, setFormMessage] = useState({ text: "", type: "" });
  const [confirmation, setConfirmation] = useState(null);
  const [fullName, setFullName] = useState("");
  const [fullNameError, setFullNameError] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [mobileNumberError, setMobileNumberError] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [dateOfBirthError, setDateOfBirthError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [termsError, setTermsError] = useState("");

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
    loadRazorpay().catch((error) => {
      setFormMessage({ text: error.message, type: "error-message" });
    });
  }, []);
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
    const maxPhotoSize = 3 * 1024 * 1024;

    if (enrollmentForm && passportPhotoInput) {
      passportPhotoInput.addEventListener("change", () => {
        const photo = passportPhotoInput.files[0];

        if (photo && photo.size > maxPhotoSize) {
          passportPhotoInput.setCustomValidity(
            "Please choose a photo smaller than 3 MB.",
          );
          setFieldErrors({ passportPhoto: "Photo must be 3 MB or smaller." });
          setFormMessage({ text: "Photo must be 3 MB or smaller.", type: "error-message" });
          return;
        }

        passportPhotoInput.setCustomValidity("");
        setFieldErrors((current) => {
          const next = { ...current };
          delete next.passportPhoto;
          return next;
        });
        setFormMessage((current) =>
          current.text === "Photo must be 3 MB or smaller."
            ? { text: "", type: "" }
            : current,
        );
      });

    }
  }, []);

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
      let registrationId = pendingRegistrationId;
      if (!registrationId) {
        const formData = Object.fromEntries(new FormData(enrollmentForm));
        formData.termsAccepted = termsAccepted;
        const photo = enrollmentForm.querySelector("#passport-photo").files[0];
        formData.passportPhoto = photo ? await readPhoto(photo) : null;
        const { data: created } = await api.post("/api/registrations", formData);
        registrationId = created.registration?._id;
        if (!registrationId) throw new Error("The saved registration response is incomplete. Please try again.");
        setPendingRegistrationId(registrationId);
        setFormMessage({ text: "Registration saved. Continue to payment to confirm your enrollment.", type: "success-message" });
      }
      const { data: order } = await api.post("/api/payment/create-order", { registrationId });
      validatePaymentOrder(order, registrationId);
      await openRazorpayCheckout(order, enrollmentForm);
    } catch (error) {
      if (error.message === "Payment cancelled" || error.message === "Payment failed") return;
      if (error.response?.status === 503 && error.response?.data?.error?.toLowerCase().includes("razorpay")) {
        setFormMessage({ text: "Razorpay is not configured. Add the Test Key ID and Secret to Backend-data/.env, then restart the backend.", type: "error-message" });
        return;
      }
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

  const openRazorpayCheckout = async (order, enrollmentForm) => {
    await loadRazorpay();
    if (!window.Razorpay) throw new Error("Payment checkout is unavailable. Please refresh and try again.");
    await new Promise((resolve, reject) => {
      let settled = false;
      const rejectPayment = (message, error = new Error(message)) => {
        if (settled) return;
        settled = true;
        setFormMessage({ text: message, type: "error-message" });
        reject(error);
      };
      const resolvePayment = () => {
        if (settled) return false;
        settled = true;
        resolve();
        return true;
      };
      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "Cricket Player Registration",
        description: "Player registration fee",
        order_id: order.orderId,
        prefill: { name: enrollmentForm.fullName?.value, contact: enrollmentForm.mobileNumber?.value },
        theme: { color: "#0f5132" },
        handler: async (response) => {
          try {
            const { data } = await api.post("/api/payment/verify", { registrationId: order.registrationId, ...response });
            if (data.registration?.paymentStatus !== "PAID" || data.registration?.registrationStatus !== "CONFIRMED") {
              throw new Error("Payment verification did not confirm the registration.");
            }
            setConfirmation(data.registration);
            setFormMessage({ text: "Registration successful.", type: "success-message" });
            setPendingRegistrationId("");
            enrollmentForm.reset();
            setFullName("");
            setFullNameError("");
            setMobileNumber("");
            setMobileNumberError("");
            setDateOfBirth("");
            setDateOfBirthError("");
            setTermsAccepted(false);
            setTermsError("");
            resolvePayment();
          } catch (error) {
            rejectPayment(error.response?.data?.error || error.message || "Payment was received but could not be verified. Please contact support.", error);
          }
        },
        modal: { ondismiss: () => rejectPayment("Payment cancelled. Your registration remains pending.", new Error("Payment cancelled")) },
      });
      checkout.on("payment.failed", (response) => {
        const description = response.error?.description || response.error?.reason;
        rejectPayment(description ? `Payment failed: ${description}` : "Payment failed. Your registration remains pending. Please try again.", new Error("Payment failed"));
      });
      checkout.open();
    });
  };

  return (
    <>
      <main>
        {confirmation && <section className="registration-confirmation" aria-live="polite">
          <h2>CRICKET PLAYER REGISTRATION SUCCESSFUL</h2>
          <p><strong>Player Name:</strong> {confirmation.fullName}</p>
          <p><strong>Registration ID:</strong> {confirmation.id}</p>
          <p><strong>Payment Amount:</strong> ₹{confirmation.paymentAmount / 100}</p>
          <p><strong>Payment Status:</strong> {confirmation.paymentStatus}</p>
          <p><strong>Registration Status:</strong> {confirmation.registrationStatus}</p>
          <p><strong>Payment Reference ID:</strong> {confirmation.paymentReferenceId}</p>
        </section>}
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
                defaultValue=""
                aria-invalid={fieldErrors.village ? "true" : "false"}
                onChange={(event) => {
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
                defaultValue=""
                aria-invalid={fieldErrors.playingRole ? "true" : "false"}
                onChange={(event) => {
                if (event.target.value) clearFieldError("playingRole");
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
                defaultValue=""
                aria-invalid={fieldErrors.jerseySize ? "true" : "false"}
                onChange={(event) => {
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
                defaultValue=""
                aria-invalid={fieldErrors.battingStyle ? "true" : "false"}
                onChange={(event) => {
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
                defaultValue=""
                aria-invalid={fieldErrors.bowlingStyle ? "true" : "false"}
                onChange={(event) => {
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
              <span className="field-help">Maximum file size: 3 MB</span>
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
    </>
  );
}
export default HomePage;
