import type { PhoneInputCountryData } from "#/src/phone-countries.ts";

type Country = PhoneInputCountryData;

export type PhoneNumber = {
  readonly number: string;
  readonly extension: string | undefined;
};

export type Detected = { readonly country: Country; readonly byResolver: boolean };

export type ResolveCountry = (
  rawValue: string,
  countries: PhoneInputCountryData[],
) => string | undefined;

const longestDialCode = 4;

export const digitsIn = (text: string) => text.replace(/\D/g, "");

export const slotsIn = ({ format }: Country) => format.split(".").length - 1;

export function readNumber(text: string, withExtension: boolean): PhoneNumber {
  const at = withExtension ? text.search(/x/i) : -1;
  if (at === -1) return { number: text, extension: undefined };
  return { number: text.slice(0, at).trimEnd(), extension: digitsIn(text.slice(at)) };
}

export const writeNumber = ({ number, extension }: PhoneNumber) =>
  extension === undefined ? number : `${number}x${extension}`;

function filledFormat(format: string, digits: string): string {
  let text = "";
  let used = 0;
  for (const mark of format) {
    if (used === digits.length) return text;
    text += mark === "." ? digits[used++] : mark;
  }
  return text;
}

export function numberText(number: string, country: Country | null): string {
  if (country === null) return number;
  const digits = digitsIn(number);
  if (digits === "") return number === "+" ? "+" : "";
  if (!digits.startsWith(country.dialCode)) return `+${digits}`;
  const national = digits.slice(country.dialCode.length);
  return `+${country.dialCode} ${filledFormat(country.format, national)}`;
}

export function phoneText({ number, extension }: PhoneNumber, country: Country | null): string {
  const text = numberText(number, country);
  return extension === undefined ? text : `${text.trimEnd()} x${extension}`;
}

export const withoutDialCode = (text: string, country: Country | null) =>
  country !== null && text.startsWith(`+${country.dialCode}`)
    ? text.slice(country.dialCode.length + 1).trimStart()
    : text;

export function withinFormat(number: string, country: Country | null): string {
  const digits = digitsIn(number);
  if (digits === "") return "";
  if (country === null || !digits.startsWith(country.dialCode)) return `+${digits}`;
  return `+${digits.slice(0, country.dialCode.length + slotsIn(country))}`;
}

const hasAreaCodeOf = ({ areaCodes, dialCode }: Country, digits: string) =>
  areaCodes?.some((areaCode) => digits.startsWith(`${dialCode}${areaCode}`)) === true;

function guessedCountry(digits: string, countries: readonly Country[]): Country | undefined {
  for (let length = longestDialCode; length > 0; length--) {
    const sharing = countries.filter(({ dialCode }) => dialCode === digits.slice(0, length));
    const [first] = sharing.toSorted((one, other) => one.priority - other.priority);
    if (first !== undefined) return sharing.find((one) => hasAreaCodeOf(one, digits)) ?? first;
  }
  return undefined;
}

export function detectCountry(
  number: string,
  countries: readonly Country[],
  resolveCountry?: ResolveCountry,
): Detected | undefined {
  const guessed = guessedCountry(digitsIn(number), countries);
  if (guessed === undefined) return undefined;
  const sharing = countries.filter(({ dialCode }) => dialCode === guessed.dialCode);
  const code = sharing.length > 1 ? resolveCountry?.(number, sharing)?.toLowerCase() : undefined;
  const resolved = sharing.find(({ iso2 }) => iso2 === code);
  return { country: resolved ?? guessed, byResolver: resolved !== undefined };
}

export function takesOver(
  { country, byResolver }: Detected,
  number: string,
  held: { readonly country: Country | null; readonly byResolver: boolean },
): boolean {
  if (country.iso2 === held.country?.iso2) return false;
  return (
    country.dialCode !== held.country?.dialCode ||
    byResolver ||
    held.byResolver ||
    hasAreaCodeOf(country, digitsIn(number))
  );
}
