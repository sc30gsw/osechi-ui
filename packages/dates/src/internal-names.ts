import { epochMillisecondsOf, platformTemporal, utc } from "#/src/internal-temporal.ts";

export function languageTag(locale: string): string {
  return locale.replaceAll("_", "-");
}

type NamedPart = "month" | "weekday" | "dayPeriod";

export type NameWidth = "long" | "short";

const mostNameLists = 500;

const nameLists = new Map<string, readonly string[]>();

function cached(key: string, make: () => readonly string[]): readonly string[] {
  const known = nameLists.get(key);
  if (known !== undefined) return known;
  const made = make();
  if (nameLists.size >= mostNameLists) nameLists.clear();
  nameLists.set(key, made);
  return made;
}

const inGregorianUtc = { timeZone: utc, calendar: "gregory", numberingSystem: "latn" } as const;

function partsIn(
  locale: string,
  options: Intl.DateTimeFormatOptions,
): (instant: number) => readonly Intl.DateTimeFormatPart[] {
  const formatter = new Intl.DateTimeFormat([locale, "en"], options);
  return (instant) => formatter.formatToParts(instant);
}

function instantOf(month: number, day: number, hour = 0): number {
  return epochMillisecondsOf(new (platformTemporal().PlainDateTime)(2023, month, day, hour), utc);
}

function partNamed(parts: readonly Intl.DateTimeFormatPart[], name: NamedPart): string {
  return parts.find(({ type }) => type === name)?.value ?? "";
}

function textOf(parts: readonly Intl.DateTimeFormatPart[]): string {
  return parts.map(({ value }) => value).join("");
}

function hasALetter(name: string): boolean {
  return /\p{L}/u.test(name);
}

type MonthNaming = { locale: string; width: NameWidth; besideDay: boolean };

export function monthNames(naming: MonthNaming): readonly string[] {
  return cached(
    `month ${naming.width} ${naming.besideDay ? "beside a day" : "alone"} ${naming.locale}`,
    () => {
      const { locale, width, besideDay } = naming;
      const beside = partsIn(locale, { ...inGregorianUtc, month: width, day: "numeric" });
      const alone = partsIn(locale, { ...inGregorianUtc, month: width });
      const long = partsIn(locale, { ...inGregorianUtc, month: "long" });
      return Array.from({ length: 12 }, (_, month) => {
        const instant = instantOf(month + 1, 1);
        const names = [
          ...(besideDay ? [partNamed(beside(instant), "month")] : []),
          textOf(alone(instant)),
        ];
        return names.find(hasALetter) ?? textOf(long(instant));
      });
    },
  );
}

function weekdaysIn(locale: string, width: NameWidth | "narrow"): readonly string[] {
  const parts = partsIn(locale, { ...inGregorianUtc, weekday: width });
  return Array.from({ length: 7 }, (_, day) => partNamed(parts(instantOf(1, 1 + day)), "weekday"));
}

export function weekdayNames(locale: string, width: NameWidth): readonly string[] {
  return cached(`weekday ${width} ${locale}`, () => weekdaysIn(locale, width));
}

export function twoLetterWeekdayNames(locale: string): readonly string[] {
  return cached(`weekday of two letters ${locale}`, () => {
    const short = weekdayNames(locale, "short");
    const cut = short.map((name) => Array.from(name).slice(0, 2).join(""));
    const tellsEachDay = (names: readonly string[]) => new Set(names).size === names.length;
    return [cut, weekdaysIn(locale, "narrow")].find(tellsEachDay) ?? short;
  });
}

export function dayPeriodNames(locale: string): readonly string[] {
  return cached(`day period ${locale}`, () => {
    const parts = partsIn(locale, { ...inGregorianUtc, hour: "numeric", hour12: true });
    const names = [1, 13].map((hour) => partNamed(parts(instantOf(1, 1, hour)), "dayPeriod"));
    return names.some((name) => /\p{Script=Latin}/u.test(name)) ? ["AM", "PM"] : names;
  });
}
