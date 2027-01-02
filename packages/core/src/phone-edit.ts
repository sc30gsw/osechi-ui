import type { PhoneInputCountryData } from "#/src/phone-countries.ts";
import {
  type Detected,
  digitsIn,
  type PhoneNumber,
  phoneText,
  readNumber,
  slotsIn,
  takesOver,
  withinFormat,
  withoutDialCode,
} from "#/src/phone-number.ts";

type Country = PhoneInputCountryData;

export type NationalPrefixBehavior = "auto" | "strip" | "preserve";

export type Phone = PhoneNumber & {
  readonly country: Country | null;
  readonly byResolver: boolean;
  readonly isPicked: boolean;
  readonly typedDialCode: boolean;
  readonly prefix: "none" | "ambiguous" | "dropped";
};

export type PhoneEdit = {
  readonly text: string;
  readonly caret: number;
  readonly erases?: "back" | "ahead";
  readonly replacesAll: boolean;
};

export type PhoneRules = {
  readonly detect: (number: string) => Detected | undefined;
  readonly international: boolean;
  readonly national: boolean;
  readonly nationalPrefixBehavior: NationalPrefixBehavior;
  readonly withCountryAutoDetect: boolean;
  readonly withExtension: boolean;
};

type EditedPhone = { readonly phone: Phone; readonly caret: number };

export const untouched = {
  byResolver: false,
  isPicked: false,
  prefix: "none",
  typedDialCode: false,
} as const;

export const shownText = (phone: Phone, international: boolean) => {
  const text = phoneText(phone, phone.country);
  return international ? text : withoutDialCode(text, phone.country);
};

const shownNumber = ({ number, country }: Phone, international: boolean) =>
  shownText({ ...untouched, number, country, extension: undefined }, international);

const signs = {
  back: {
    each: /[\d+x]/gi,
    next: (text: string, caret: number) => text.slice(0, caret).search(/[\d+x][^\d+x]*$/i),
  },
  ahead: {
    each: /[\dx]/gi,
    next: (text: string, caret: number) => {
      const past = text.slice(caret).search(/[\dx]/i);
      return past === -1 ? -1 : caret + past;
    },
  },
} as const;

function pastTheMarks(shown: string, made: PhoneEdit): PhoneEdit {
  if (made.erases === undefined) return made;
  const { each, next } = signs[made.erases];
  if ((made.text.match(each)?.length ?? 0) !== (shown.match(each)?.length ?? 0)) return made;
  const at = next(shown, made.caret);
  if (at === -1) return shown === "+" ? made : { ...made, text: shown };
  return { ...made, text: shown.slice(0, at) + shown.slice(at + 1), caret: at };
}

function isOneInsertion(before: string, after: string): boolean {
  let same = 0;
  while (same < before.length && before[same] === after[same]) same++;
  return after.length > before.length && after.endsWith(before.slice(same));
}

const afterDigit = (text: string, count: number) => {
  const digits = [...text.matchAll(/\d/g)];
  if (count <= 0) return digits[0]?.index ?? 0;
  const digit = digits[count - 1];
  return digit === undefined ? text.length : digit.index + 1;
};

type Typed = PhoneNumber & {
  readonly text: string;
  readonly caret: number;
  readonly digits: string;
  readonly hasPlus: boolean;
  readonly firstDiffers: boolean;
  readonly replaces: boolean;
  readonly replacesAll: boolean;
  readonly startsAgain: boolean;
  readonly losesItsStart: boolean;
  readonly typedDialCode: boolean;
};

function readTyped(from: Phone, made: PhoneEdit, rules: PhoneRules): Typed {
  const start = Math.max(made.text.lastIndexOf("+"), 0);
  const text = made.text.slice(start);
  const read = readNumber(text, rules.withExtension);
  const { number } = read;
  const hasPlus = number.startsWith("+");
  const before = shownNumber(from, rules.international);
  const replaces =
    !number.startsWith(before) && !before.startsWith(number) && !isOneInsertion(before, number);
  const startsAgain = replaces || start > 0 || before === "" || before === "+";
  return {
    ...read,
    text,
    caret: Math.max(made.caret - start, 0),
    digits: digitsIn(number),
    hasPlus,
    firstDiffers: number[0] !== before[0],
    replaces,
    replacesAll: made.replacesAll,
    startsAgain,
    losesItsStart: start > 0,
    typedDialCode: startsAgain ? hasPlus : from.typedDialCode,
  };
}

function nationalDigits(country: Country, typed: Typed, { international }: PhoneRules): string {
  const { digits, hasPlus } = typed;
  const { dialCode, areaCodes } = country;
  if (!digits.startsWith(dialCode)) return digits;
  const slots = slotsIn(country);
  const couldBeNational = areaCodes?.some((areaCode) => areaCode.startsWith(dialCode)) === true;
  const isWhole = international
    ? !couldBeNational || digits.length > slots
    : typed.replacesAll && digits.length === dialCode.length + slots;
  return hasPlus || isWhole ? digits.slice(dialCode.length) : digits;
}

type Written = Pick<Phone, "number" | "prefix">;

type Beginning = {
  readonly isFresh: boolean;
  readonly isAmbiguous: boolean;
};

function beginningOf({ dialCode }: Country, from: Phone, typed: Typed): Beginning {
  const isOnlyDialCode = from.number === `+${dialCode}`;
  return {
    isFresh: from.number === "" || isOnlyDialCode,
    isAmbiguous:
      !typed.typedDialCode &&
      (isOnlyDialCode || (from.prefix === "ambiguous" && !typed.startsAgain)),
  };
}

type Prefixed = { readonly national: string; readonly withoutPrefix: string };

function typesThePrefix(
  { national, withoutPrefix }: Prefixed,
  { isFresh }: Beginning,
  from: Phone,
  typed: Typed,
  rules: PhoneRules,
): boolean {
  if (typed.typedDialCode || from.prefix === "dropped") return false;
  const begins = isFresh || (typed.replaces && (withoutPrefix === "" || typed.firstDiffers));
  if (!begins) return false;
  const strips = rules.nationalPrefixBehavior === "strip";
  if (typed.hasPlus) return strips && withoutPrefix === "";
  return national === typed.digits && (strips || rules.international);
}

function writtenIn(country: Country, from: Phone, typed: Typed, rules: PhoneRules): Written {
  const { dialCode, nationalPrefix = "" } = country;
  const national = nationalDigits(country, typed, rules);
  const mayDropThePrefix = nationalPrefix !== "" && rules.nationalPrefixBehavior !== "preserve";
  if (!mayDropThePrefix || !national.startsWith(nationalPrefix)) {
    return { number: `+${dialCode}${national}`, prefix: "none" };
  }
  const withoutPrefix = national.slice(nationalPrefix.length);
  const beginning = beginningOf(country, from, typed);
  const { isFresh, isAmbiguous } = beginning;
  const isTyped = typesThePrefix({ national, withoutPrefix }, beginning, from, typed, rules);
  const isTooLong =
    national.length > slotsIn(country) && (isFresh || typed.replaces || isAmbiguous);
  if (!isTyped && !isTooLong && nationalPrefix !== "0") {
    return { number: `+${dialCode}${national}`, prefix: isAmbiguous ? "ambiguous" : "none" };
  }
  return {
    number: `+${dialCode}${withoutPrefix}`,
    prefix: isTyped && withoutPrefix === "" ? "dropped" : "none",
  };
}

function caretIn(phone: Phone, typed: Typed, whole: string, { international }: PhoneRules): number {
  const { caret, digits, extension, hasPlus, text } = typed;
  const dialCode = international ? (phone.country?.dialCode ?? "") : "";
  const mark = text.search(/x/i);
  if (extension !== undefined && caret > mark) {
    const passed = digitsIn(text.slice(mark, caret)).length;
    return shownText(phone, international).length - extension.length + passed;
  }
  const alone = shownNumber(phone, international);
  const shown = extension === undefined ? alone : alone.trimEnd();
  const isOnlyDialCode = phone.number === `+${dialCode}`;
  if (caret >= typed.number.length || (typed.losesItsStart && isOnlyDialCode)) return shown.length;
  const passed = digitsIn(text.slice(0, caret)).length;
  if (passed === 0) return Math.min(caret, afterDigit(shown, 0));
  const inTheField = international ? whole : withoutDialCode(whole, phone.country);
  const isPastTheDialCode = !hasPlus || (passed >= dialCode.length && digits.startsWith(dialCode));
  return afterDigit(
    shown,
    Math.max(
      passed + digitsIn(inTheField).length - digits.length,
      isPastTheDialCode ? dialCode.length : 0,
    ),
  );
}

function emptied(from: Phone, hasPlus: boolean, isOpen: boolean): EditedPhone {
  const number = hasPlus ? "+" : "";
  const phone: Phone = {
    ...from,
    number,
    extension: undefined,
    isPicked: from.isPicked && !isOpen,
    prefix: "none",
    typedDialCode: hasPlus,
  };
  return { phone, caret: number.length };
}

type Chosen = Pick<Phone, "country" | "byResolver" | "isPicked">;

function chosenCountry(
  from: Phone,
  typed: Typed,
  whole: string,
  detectsAny: boolean,
  { detect }: PhoneRules,
): Chosen {
  const { country } = from;
  const named = typed.hasPlus && !detectsAny ? detect(typed.number)?.country : undefined;
  const leavesTheCountry = named !== undefined && named.dialCode !== country?.dialCode;
  const isPicked = from.isPicked && !leavesTheCountry;
  const detected = detectsAny || leavesTheCountry ? detect(whole) : undefined;
  if (detected === undefined) return { country, byResolver: from.byResolver, isPicked };
  const next = takesOver(detected, whole, from) ? detected.country : country;
  const isDetected = detected.country.iso2 === next?.iso2;
  return {
    country: next,
    byResolver: isDetected ? detected.byResolver : from.byResolver,
    isPicked,
  };
}

export function editedPhone(from: Phone, made: PhoneEdit, rules: PhoneRules): EditedPhone {
  const { country } = from;
  const typed = readTyped(from, pastTheMarks(shownText(from, rules.international), made), rules);
  const { digits, extension, hasPlus, typedDialCode } = typed;
  const isOpen = rules.withCountryAutoDetect || country === null;
  if (digits === "") return emptied(from, hasPlus, isOpen);
  if (rules.national && country === null && !hasPlus) {
    const phone: Phone = {
      ...from,
      number: digits,
      extension,
      typedDialCode,
      prefix: "none",
    };
    return { phone, caret: caretIn(phone, typed, digits, rules) };
  }
  const leavesTheDialCode = country !== null && hasPlus && !digits.startsWith(country.dialCode);
  const { number: whole, prefix }: Written =
    country === null || leavesTheDialCode
      ? { number: `+${digits}`, prefix: "none" }
      : writtenIn(country, from, typed, rules);
  const chosen = chosenCountry(from, typed, whole, isOpen && !from.isPicked, rules);
  const phone: Phone = {
    ...chosen,
    number: withinFormat(whole, chosen.country),
    extension,
    typedDialCode: typedDialCode || (rules.international && !hasPlus && whole === `+${digits}`),
    prefix,
  };
  return { phone, caret: caretIn(phone, typed, whole, rules) };
}
