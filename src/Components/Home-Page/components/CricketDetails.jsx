import { JERSEY_SIZES } from "../utils/homepageUtils.js";

function CricketDetails({
  playingRole,
  jerseySize,
  battingStyle,
  bowlingStyle,
  fieldErrors,
  onPlayingRoleChange,
  onJerseySizeChange,
  onBattingStyleChange,
  onBowlingStyleChange,
}) {
  const showBatting =
    playingRole === "batting" || playingRole === "all-rounder";
  const showBowling =
    playingRole === "bowling" || playingRole === "all-rounder";

  return (
    <>
      <div className="form-field">
        <label htmlFor="playing-role">Playing Role</label>
        <select
          id="playing-role"
          name="playingRole"
          value={playingRole}
          aria-invalid={fieldErrors.playingRole ? "true" : "false"}
          onChange={(event) => onPlayingRoleChange(event.target.value)}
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
          <span className="field-error" role="alert">
            {fieldErrors.playingRole}
          </span>
        )}
      </div>
      <div className="form-field">
        <label htmlFor="jersey-size">Jersey Size</label>
        <select
          id="jersey-size"
          name="jerseySize"
          value={jerseySize}
          aria-invalid={fieldErrors.jerseySize ? "true" : "false"}
          onChange={(event) => onJerseySizeChange(event.target.value)}
          required
        >
          <option value="" disabled>
            Select your jersey size
          </option>
          {JERSEY_SIZES.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        {fieldErrors.jerseySize && (
          <span className="field-error" role="alert">
            {fieldErrors.jerseySize}
          </span>
        )}
      </div>
      {showBatting && (
        <div className="form-field" id="batting-field">
          <label htmlFor="batting-style">Batting</label>
          <select
            id="batting-style"
            name="battingStyle"
            value={battingStyle}
            aria-invalid={fieldErrors.battingStyle ? "true" : "false"}
            onChange={(event) => onBattingStyleChange(event.target.value)}
            required
          >
            <option value="" disabled>
              Select batting style
            </option>
            <option value="right-hand">Right-hand</option>
            <option value="left-hand">Left-hand</option>
          </select>
          {fieldErrors.battingStyle && (
            <span className="field-error" role="alert">
              {fieldErrors.battingStyle}
            </span>
          )}
        </div>
      )}
      {showBowling && (
        <div className="form-field" id="bowling-field">
          <label htmlFor="bowling-style">Bowling</label>
          <select
            id="bowling-style"
            name="bowlingStyle"
            value={bowlingStyle}
            aria-invalid={fieldErrors.bowlingStyle ? "true" : "false"}
            onChange={(event) => onBowlingStyleChange(event.target.value)}
            required
          >
            <option value="" disabled>
              Select bowling style
            </option>
            <option value="right-hand">Right-hand</option>
            <option value="left-hand">Left-hand</option>
          </select>
          {fieldErrors.bowlingStyle && (
            <span className="field-error" role="alert">
              {fieldErrors.bowlingStyle}
            </span>
          )}
        </div>
      )}
    </>
  );
}

export default CricketDetails;
