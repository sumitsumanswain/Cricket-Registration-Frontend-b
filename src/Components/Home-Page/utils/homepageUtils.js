import { getApiErrorMessage } from "../../../api.js";

export const MAX_PASSPORT_PHOTO_SIZE = 1.5 * 1024 * 1024;
export const PASSPORT_PHOTO_SIZE_ERROR = "Photo must be 1.5 MB or smaller.";

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const VILLAGES = [
  "Parsurampur",
  "Bentapada",
  "Balipada",
  "Manapur",
  "Kulagada",
  "Karikol",
  "Haridagahira",
];

export const JERSEY_SIZES = [
  ["s", "S - (38)"],
  ["m", "M - (40)"],
  ["l", "L - (42)"],
  ["xl", "XL - (44)"],
  ["xxl", "XXL - (48)"],
];

export function getRequestErrorMessage(error) {
  if (error.response?.data?.code || error.response?.data?.message) {
    return getApiErrorMessage(
      error,
      "Unable to submit registration. Please try again.",
    );
  }
  if (error.response?.data?.error) return error.response.data.error;
  if (error.code === "ECONNABORTED")
    return "The backend request timed out. Please try again.";
  if (!error.response)
    return "The backend is unavailable. Confirm it is running on port 3001.";
  return "Unable to submit registration. Please try again.";
}

export function readPhoto(photo) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve({
        name: photo.name,
        size: photo.size,
        type: photo.type,
        dataUrl: reader.result,
      });
    reader.onerror = reject;
    reader.readAsDataURL(photo);
  });
}

export function validateFullName(value) {
  const letterCount = [...value].filter((character) =>
    /\p{L}/u.test(character),
  ).length;

  if (letterCount < 5) return "Please enter at least 5 letters.";
  if (letterCount > 15) return "Name cannot contain more than 15 letters.";
  return "";
}

export function validateMobileNumber(value) {
  return /^\d{10}$/.test(value)
    ? ""
    : "Mobile number must be exactly 10 digits.";
}

export function formatDateForDisplay(value) {
  if (!value) return "";
  const [year, month, day] = value.split("-").map(Number);
  return `${String(day).padStart(2, "0")} ${MONTH_NAMES[month - 1]} ${year}`;
}

export function calculateAge(value) {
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
  )
    return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (birthDate > today) return null;

  let age = today.getFullYear() - year;
  const birthdayHasNotOccurred =
    today.getMonth() < birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() &&
      today.getDate() < birthDate.getDate());

  return birthdayHasNotOccurred ? age - 1 : age;
}

export function formatAge(value) {
  const age = calculateAge(value);
  return age === null ? "" : `${age} years`;
}
