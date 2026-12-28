import { useEffect, useRef, useState } from "react";
import { formatDateForDisplay, MONTH_NAMES } from "../utils/homepageUtils.js";
import "./CustomDatePicker.css";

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
  const years = Array.from(
    { length: todayYear - 1900 + 1 },
    (_, index) => todayYear - index,
  );

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target))
        setIsOpen(false);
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
    const nextValue =
      value ||
      `${todayYear}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(
        today.getDate(),
      ).padStart(2, "0")}`;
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
  for (let index = 0; index < firstDay; index += 1)
    calendarDays.push(null);
  for (let day = 1; day <= daysInMonth; day += 1)
    calendarDays.push(day);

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
          <button
            type="button"
            className="date-calendar-button"
            onClick={openCalendar}
            aria-label="Open calendar"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 2v3M17 2v3M3.5 9h17M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
            </svg>
          </button>
        )}
      </div>
      {isOpen && (
        <div className="custom-calendar" role="dialog" aria-label="Choose date of birth">
          <div className="calendar-heading">
            <span>
              {formatDateForDisplay(
                [
                  selectedYear,
                  String(selectedMonth + 1).padStart(2, "0"),
                  String(selectedDay).padStart(2, "0"),
                ].join("-"),
              )}
            </span>
          </div>
          <div className="calendar-selectors">
            <label>
              <span>Date</span>
              <select
                value={selectedDay}
                onChange={(event) => setSelectedDay(Number(event.target.value))}
              >
                {Array.from({ length: daysInMonth }, (_, index) => index + 1).map(
                  (day) => (
                    <option key={day} value={day}>
                      {day}
                    </option>
                  ),
                )}
              </select>
            </label>
            <label>
              <span>Month</span>
              <select
                value={selectedMonth}
                onChange={(event) => updateMonth(Number(event.target.value))}
              >
                {MONTH_NAMES.map((month, index) => (
                  <option key={month} value={index}>
                    {month}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Year</span>
              <select
                value={selectedYear}
                onChange={(event) => updateYear(Number(event.target.value))}
              >
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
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
              if (!day)
                return <span className="calendar-empty" key={`empty-${index}`} />;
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

export default CustomDatePicker;
