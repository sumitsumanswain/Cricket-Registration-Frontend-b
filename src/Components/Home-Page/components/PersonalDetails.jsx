import CustomDatePicker from "./CustomDatePicker.jsx";
import { formatAge, VILLAGES } from "../utils/homepageUtils.js";

function PersonalDetails({
  fullName,
  fullNameError,
  mobileNumber,
  mobileNumberError,
  dateOfBirth,
  dateOfBirthError,
  village,
  fieldErrors,
  onFullNameChange,
  onMobileNumberChange,
  onDateOfBirthChange,
  onVillageChange,
}) {
  return (
    <>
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
          onChange={(event) => onFullNameChange(event.target.value)}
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
          onChange={(event) =>
            onMobileNumberChange(event.target.value.replace(/\D/g, ""))
          }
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
            onChange={onDateOfBirthChange}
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
          onChange={(event) => onVillageChange(event.target.value)}
          required
        >
          <option value="" disabled>
            Select your village
          </option>
          {VILLAGES.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        {fieldErrors.village && (
          <span className="field-error" role="alert">
            {fieldErrors.village}
          </span>
        )}
      </div>
    </>
  );
}

export default PersonalDetails;
