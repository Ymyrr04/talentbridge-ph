import { getCountries, getCountryCallingCode, parsePhoneNumberFromString } from "libphonenumber-js";

const names = new Intl.DisplayNames(["en"], { type: "region" });
export const PHONE_COUNTRIES = getCountries().map((country) => ({ country, code: `+${getCountryCallingCode(country)}`, label: names.of(country) ?? country })).sort((a, b) => a.label.localeCompare(b.label));

/** Only syntax/length is checked: this optional score item is not verification. */
export function scorePhoneValue(code: string, number: string): string | null {
  if (!number) return null;
  if (!/^\d+$/.test(number)) throw new Error("Phone number must contain digits only after the country code.");
  if (!PHONE_COUNTRIES.some((c) => c.code === code)) throw new Error("Choose a country code.");
  const phone = `${code}${number}`;
  const digits = phone.length - 1;
  if (digits < 7 || digits > 15) throw new Error("Phone number must have 7–15 digits total, including the country code.");
  return phone;
}

export function splitScorePhone(value: string | null) {
  const parsed = value ? parsePhoneNumberFromString(value) : undefined;
  if (parsed) return { code: `+${parsed.countryCallingCode}`, number: String(parsed.nationalNumber) };
  const compact = value?.replace(/[\s()-]/g, "") ?? "";
  const match = [...PHONE_COUNTRIES].sort((a, b) => b.code.length - a.code.length).find((c) => compact.startsWith(c.code));
  return match ? { code: match.code, number: compact.slice(match.code.length) } : { code: "+63", number: compact };
}