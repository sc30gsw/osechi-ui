import type { PhoneInputCountryData } from "#/src/phone-countries.ts";
import { type Phone, untouched } from "#/src/phone-edit.ts";
import {
  type Detected,
  digitsIn,
  phoneText,
  readNumber,
  takesOver,
  withinFormat,
  writeNumber,
} from "#/src/phone-number.ts";

type Country = PhoneInputCountryData;

export type ValueRules = {
  readonly countries: readonly Country[];
  readonly detect: (number: string) => Detected | undefined;
  readonly international: boolean;
  readonly national: boolean;
  readonly withExtension: boolean;
};

/** @public */
export type PhoneInputChangeDetails = {
  /** The number as it is written with its dial code, such as `+1 (202) 555-1234`. */
  readonly formattedValue: string;
  /** The chosen country, `null` for none. */
  readonly country: PhoneInputCountryData | null;
  /** The digits of the extension, empty for none. Only given with `withExtension`. */
  readonly extension?: string;
};

export function valueOf({ number, extension, country }: Phone, national: boolean): string {
  if (!national) return writeNumber({ number, extension });
  const dialCode = country === null ? "+" : `+${country.dialCode}`;
  if (number.startsWith(dialCode)) {
    return writeNumber({ number: number.slice(dialCode.length), extension });
  }
  return number.startsWith("+") ? "" : writeNumber({ number, extension });
}

export const detailsOf = (phone: Phone, withExtension: boolean): PhoneInputChangeDetails => ({
  formattedValue: phoneText(phone, phone.country),
  country: phone.country,
  ...(withExtension ? { extension: phone.extension ?? "" } : {}),
});

function withDialCodeOf(country: Country | null, value: string, rules: ValueRules) {
  const read = readNumber(value, rules.withExtension);
  const isShort = rules.national && country !== null && value !== "";
  return isShort ? { ...read, number: `+${country.dialCode}${read.number}` } : read;
}

function detected(phone: Phone, { detect, national }: ValueRules): Phone {
  const found = national ? undefined : detect(phone.number);
  if (found === undefined) return phone;
  if (takesOver(found, phone.number, phone)) return { ...phone, ...found };
  return found.country.iso2 === phone.country?.iso2
    ? { ...phone, byResolver: found.byResolver }
    : phone;
}

export function phoneAtTheStart(
  value: string | undefined,
  defaultCountry: string | undefined,
  rules: ValueRules,
): Phone {
  const country =
    rules.countries.find(({ iso2 }) => iso2 === defaultCountry?.toLowerCase()) ?? null;
  if (value === undefined) {
    const number = country !== null && rules.international ? `+${country.dialCode}` : "";
    return { ...untouched, number, extension: undefined, country };
  }
  const found = rules.national
    ? undefined
    : rules.detect(readNumber(value, rules.withExtension).number);
  const chosen = { country, byResolver: false, ...found };
  return { ...untouched, ...chosen, ...withDialCodeOf(chosen.country, value, rules) };
}

export const phoneOfTheApp = (value: string, held: Phone, rules: ValueRules): Phone =>
  detected(
    {
      ...held,
      ...withDialCodeOf(held.country, value, rules),
      typedDialCode: false,
      prefix: "none",
    },
    rules,
  );

export const detectedAgain = (
  phone: Phone,
  before: Pick<ValueRules, "detect">,
  rules: ValueRules,
): Phone =>
  before.detect(phone.number)?.country.iso2 === rules.detect(phone.number)?.country.iso2
    ? phone
    : detected(phone, rules);

export function withAnOfferedCountry(phone: Phone, rules: ValueRules): Phone {
  const isOffered = rules.countries.some(({ iso2 }) => iso2 === phone.country?.iso2);
  if (phone.country === null || isOffered) return phone;
  const value = valueOf(phone, rules.national);
  const found = rules.national ? undefined : rules.detect(phone.number)?.country;
  const country = found ?? rules.countries[0] ?? null;
  return { ...phone, country, byResolver: false, ...withDialCodeOf(country, value, rules) };
}

export function withCountry(phone: Phone, country: Country, national: boolean): Phone {
  const digits = digitsIn(phone.number);
  const from = phone.country?.dialCode ?? "";
  const isKept = from === "" ? national && !phone.number.startsWith("+") : digits.startsWith(from);
  const kept = isKept ? digits.slice(from.length) : "";
  return {
    ...untouched,
    number: withinFormat(`+${country.dialCode}${kept}`, country),
    extension: phone.extension,
    country,
    isPicked: true,
  };
}
