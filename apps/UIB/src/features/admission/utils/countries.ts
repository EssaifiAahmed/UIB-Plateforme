import {
  getCountries,
  getCountryCallingCode,
  isValidPhoneNumber,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";

export type CountryOption = {
  code: CountryCode;
  name: string;
  dialCode: string;
  flagUrl: string;
};

const regionNames =
  typeof Intl !== "undefined" && "DisplayNames" in Intl
    ? new Intl.DisplayNames(["fr"], { type: "region" })
    : null;

const countryName = (code: CountryCode) => {
  if (code === "MA") return "Maroc";
  return regionNames?.of(code) || code;
};

export const countryOptions: CountryOption[] = getCountries()
  .map((code) => ({
    code,
    name: countryName(code),
    dialCode: `+${getCountryCallingCode(code)}`,
    flagUrl: `https://flagcdn.com/w40/${code.toLowerCase()}.png`,
  }))
  .sort((a, b) => a.name.localeCompare(b.name, "fr"));

export const normalizeCountrySearch = (value = "") =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export const findCountryByName = (name?: string) => {
  const normalizedName = normalizeCountrySearch(name);
  return countryOptions.find((country) => normalizeCountrySearch(country.name) === normalizedName);
};

export const defaultCountry = findCountryByName("Maroc") || countryOptions[0];

export const findCountryByCode = (code?: string) =>
  countryOptions.find((country) => country.code.toLowerCase() === code?.toLowerCase());

export const findCountryByPhone = (phone?: string) => {
  const rawPhone = phone?.replace(/\s/g, "") || "";
  if (!rawPhone.startsWith("+")) return null;

  return [...countryOptions]
    .sort((a, b) => b.dialCode.length - a.dialCode.length)
    .find((country) => rawPhone.startsWith(country.dialCode)) || null;
};

export const buildInternationalPhone = (phone: string, dialCode?: string) => {
  const rawPhone = phone.replace(/\s/g, "");
  if (!dialCode || rawPhone.startsWith("+")) return rawPhone;

  const nationalNumber = rawPhone.replace(/^0+/, "");
  return `${dialCode}${nationalNumber}`;
};

export const getNationalPhoneValue = (phone: string | undefined, country?: CountryOption | null) => {
  if (!phone) return "";
  const rawPhone = phone.replace(/\s/g, "");
  if (!country || !rawPhone.startsWith("+")) return rawPhone;

  const parsedPhone = parsePhoneNumberFromString(rawPhone);
  if (parsedPhone?.country === country.code) {
    return parsedPhone.nationalNumber;
  }

  return rawPhone.startsWith(country.dialCode) ? rawPhone.slice(country.dialCode.length) : rawPhone;
};

export const isValidPhoneForCountry = (phone: string, countryCode?: string) => {
  const country = findCountryByCode(countryCode);
  if (!country) return false;

  const rawPhone = phone.replace(/\s/g, "");
  const phoneToValidate = rawPhone.startsWith("+") ? rawPhone : phone;
  return isValidPhoneNumber(phoneToValidate, country.code);
};
