import { useEffect, useState } from "react";
import axios from "axios";
import "./Homepage.css";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";
const RAZORPAY_SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";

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

function HomePage() {
  const [submitting, setSubmitting] = useState(false);
  const [formMessage, setFormMessage] = useState({ text: "", type: "" });
  const [confirmation, setConfirmation] = useState(null);
  useEffect(() => {
    if (document.querySelector(`script[src="${RAZORPAY_SCRIPT}"]`)) return;
    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT;
    script.async = true;
    script.onerror = () => setFormMessage({ text: "Unable to load secure payment checkout.", type: "error-message" });
    document.body.appendChild(script);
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
    const enrollmentForm = event.currentTarget;
    if (!enrollmentForm.checkValidity()) { enrollmentForm.reportValidity(); return; }
    setSubmitting(true); setFormMessage({ text: "", type: "" });
    try {
      const formData = Object.fromEntries(new FormData(enrollmentForm));
      const photo = enrollmentForm.querySelector("#passport-photo").files[0];
      formData.passportPhoto = photo ? await readPhoto(photo) : null;
      const { data: created } = await axios.post(`${API_BASE_URL}/registrations`, formData);
      const { data: order } = await axios.post(`${API_BASE_URL}/payment/create-order`, { registrationId: created.registration._id });
      await openRazorpayCheckout(order, enrollmentForm);
    } catch (error) {
      if (error.message === "Payment cancelled" || error.message === "Payment failed") return;
      if (error.response?.status === 503 && error.response?.data?.error?.toLowerCase().includes("razorpay")) {
        setFormMessage({ text: "Razorpay is not configured. Add the Test Key ID and Secret to Backend-data/.env, then restart the backend.", type: "error-message" });
        return;
      }
      const message = error.response?.status === 409
        ? "This mobile number is already registered. Please use a different number."
        : error.response?.data?.error || "Unable to submit registration. Please try again.";
      setFormMessage({ text: message, type: "error-message" });
    }
    finally { setSubmitting(false); }
  };

  const openRazorpayCheckout = async (order, enrollmentForm) => {
    if (!window.Razorpay) throw new Error("Payment checkout is unavailable. Please refresh and try again.");
    await new Promise((resolve, reject) => {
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
            const { data } = await axios.post(`${API_BASE_URL}/payment/verify`, { registrationId: order.registrationId, ...response });
            setConfirmation(data.registration);
            setFormMessage({ text: "Payment verified successfully.", type: "success-message" });
            enrollmentForm.reset();
            resolve();
          } catch (error) {
            setFormMessage({ text: error.response?.data?.error || "Payment was received but could not be verified. Please contact support.", type: "error-message" });
            reject(error);
          }
        },
        modal: { ondismiss: () => { setFormMessage({ text: "Payment cancelled. Your registration remains pending.", type: "error-message" }); reject(new Error("Payment cancelled")); } },
      });
      checkout.on("payment.failed", (response) => { setFormMessage({ text: response.error?.description || "Payment failed. Please try again.", type: "error-message" }); reject(new Error("Payment failed")); });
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
                required
              />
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
