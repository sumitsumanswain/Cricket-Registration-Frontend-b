import {
  MAX_PASSPORT_PHOTO_SIZE,
  PASSPORT_PHOTO_SIZE_ERROR,
} from "../utils/homepageUtils.js";

function PlayerPhotoUpload({ fieldErrors, resetKey, onChange }) {
  const handleChange = (event) => {
    const photo = event.target.files?.[0] || null;
    if (photo && photo.size > MAX_PASSPORT_PHOTO_SIZE) {
      event.target.setCustomValidity(PASSPORT_PHOTO_SIZE_ERROR);
      onChange(null, PASSPORT_PHOTO_SIZE_ERROR);
      return;
    }
    event.target.setCustomValidity("");
    onChange(photo, "");
  };

  return (
    <div className="form-field">
      <label htmlFor="passport-photo">Passport Size Photo</label>
      <input
        key={resetKey}
        id="passport-photo"
        name="passportPhoto"
        type="file"
        accept="image/*"
        aria-invalid={fieldErrors.passportPhoto ? "true" : "false"}
        onChange={handleChange}
        required
      />
      <span className="field-help">Maximum file size: 1.5 MB</span>
      {fieldErrors.passportPhoto && (
        <span className="field-error" role="alert">
          {fieldErrors.passportPhoto}
        </span>
      )}
    </div>
  );
}

export default PlayerPhotoUpload;
