import { useEffect, useState } from "react";
import { api, getApiErrorMessage } from "../api.js";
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

function HomePage() {
  const [submitting, setSubmitting] = useState(false);
  const [pendingRegistrationId, setPendingRegistrationId] = useState("");
  const [formMessage, setFormMessage] = useState({ text: "", type: "" });
  const [confirmation, setConfirmation] = useState(null);
  const [fullName, setFullName] = useState("");
  const [fullNameError, setFullNameError] = useState("");
  useEffect(() => {
    loadRazorpay().catch((error) => {
      setFormMessage({ text: error.message, type: "error-message" });
    });
  }, []);
  useEffect(() => {
    const dateOfBirthInput = document.querySelector("#date-of-birth");
    const ageInput = document.querySelector("#age");

    if (dateOfBirthInput && ageInput) {
      const today = new Date();
      const todayAsInputValue = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0"),
      ].join("-");

      dateOfBirthInput.max = todayAsInputValue;

      const updateAge = () => {
        if (!dateOfBirthInput.value) {
          ageInput.value = "";
          return;
        }

        const birthDate = new Date(`${dateOfBirthInput.value}T00:00:00`);
        let age = today.getFullYear() - birthDate.getFullYear();
        const birthdayHasNotOccurred =
          today.getMonth() < birthDate.getMonth() ||
          (today.getMonth() === birthDate.getMonth() &&
            today.getDate() < birthDate.getDate());

        if (birthdayHasNotOccurred) {
          age -= 1;
        }

        ageInput.value = age >= 0 ? `${age} years` : "";
      };

      dateOfBirthInput.addEventListener("input", updateAge);
      dateOfBirthInput.addEventListener("change", updateAge);
    }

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
          setFormMessage({ text: "Photo must be 3 MB or smaller.", type: "error-message" });
          return;
        }

        passportPhotoInput.setCustomValidity("");
        setFormMessage({ text: "", type: "" });
      });

    }
  }, []);

  const submitRegistration = async (event) => {
    event.preventDefault();
    if (submitting) return;
    const enrollmentForm = event.currentTarget;
    const fullNameInput = enrollmentForm.querySelector("#full-name");
    const nameError = validateFullName(fullNameInput.value);
    setFullNameError(nameError);
    fullNameInput.setCustomValidity(nameError);
    if (nameError) {
      fullNameInput.reportValidity();
      return;
    }
    if (!enrollmentForm.checkValidity()) { enrollmentForm.reportValidity(); return; }
    setSubmitting(true); setFormMessage({ text: "", type: "" });
    try {
      let registrationId = pendingRegistrationId;
      if (!registrationId) {
        const formData = Object.fromEntries(new FormData(enrollmentForm));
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
      setFormMessage({ text: message, type: "error-message" });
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
            setFormMessage({ text: "Payment verified successfully.", type: "success-message" });
            setPendingRegistrationId("");
            enrollmentForm.reset();
            setFullName("");
            setFullNameError("");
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
          <form className="enrollment-form" id="enrollment-form" onSubmit={submitRegistration}>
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
                  const error = validateFullName(value);
                  setFullName(value);
                  setFullNameError(error);
                  event.target.setCustomValidity(error);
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
                inputMode="tel"
                required
              />
            </div>
            <div className="form-row">
              <div className="form-field">
                <label htmlFor="date-of-birth">D.O.B</label>
                <input
                  id="date-of-birth"
                  name="dateOfBirth"
                  type="date"
                  autoComplete="bday"
                  required
                />
              </div>
              <div className="form-field">
                <label htmlFor="age">Age</label>
                <input
                  id="age"
                  name="age"
                  type="text"
                  placeholder="Auto calculated"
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
            </div>
            <div className="form-field">
              <label htmlFor="playing-role">Playing Role</label>
              <select id="playing-role" name="playingRole" defaultValue="" required>
                <option value="" disabled>
                  Select your playing role
                </option>
                <option value="batting">Batting</option>
                <option value="bowling">Bowling</option>
                <option value="all-rounder">All-rounder</option>
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="jersey-size">Jersey Size</label>
              <select id="jersey-size" name="jerseySize" defaultValue="" required>
                <option value="" disabled>
                  Select your jersey size
                </option>
                <option value="s">S - (38)</option>
                <option value="m">M - (40)</option>
                <option value="l">L - (42)</option>
                <option value="xl">XL - (44)</option>
                <option value="xxl">XXL - (48)</option>
              </select>
            </div>
            <div className="form-field" id="batting-field" hidden>
              <label htmlFor="batting-style">Batting</label>
              <select id="batting-style" name="battingStyle" defaultValue="" disabled>
                <option value="" disabled>
                  Select batting style
                </option>
                <option value="right-hand">Right-hand</option>
                <option value="left-hand">Left-hand</option>
              </select>
            </div>
            <div className="form-field" id="bowling-field" hidden>
              <label htmlFor="bowling-style">Bowling</label>
              <select id="bowling-style" name="bowlingStyle" defaultValue="" disabled>
                <option value="" disabled>
                  Select bowling style
                </option>
                <option value="right-hand">Right-hand</option>
                <option value="left-hand">Left-hand</option>
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="passport-photo">Passport Size Photo</label>
              <input
                id="passport-photo"
                name="passportPhoto"
                type="file"
                accept="image/*"
                required
              />
              <span className="field-help">Maximum file size: 3 MB</span>
            </div>
            <button className="submit-button" type="submit" disabled={submitting}>
              {submitting ? "Submitting…" : "Submit ₹100"}
            </button>
            <p
              id="form-message"
              className="form-message"
              role="status"
              aria-live="polite"
            >{formMessage.text}</p>
          </form>
        </section>
      </main>
    </>
  );
}
export default HomePage;
