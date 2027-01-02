import { expect, test } from "vite-plus/test";
import { typedDate } from "#/src/internal-typed-date.ts";

const options = { format: "MMMM D, YYYY", locale: "en", withTime: false, parser: undefined };

test("a text is read in the format of the input, whatever its case", () => {
  expect(typedDate("March 14, 2026", options)).toBe("2026-03-14");
  expect(typedDate("march 14, 2026", options)).toBe("2026-03-14");
  expect(typedDate("14/03/2026", { ...options, format: "DD/MM/YYYY" })).toBe("2026-03-14");
  expect(typedDate("14 mars 2026", { ...options, format: "D MMMM YYYY", locale: "fr" })).toBe(
    "2026-03-14",
  );
});

test("a text in another format is read as a written date, or as the browser reads it", () => {
  expect(typedDate("2026-03-14", options)).toBe("2026-03-14");
  expect(typedDate("01/25/2026", options)).toBe("2026-01-25");
  expect(typedDate("2026", options)).toBe("2026-01-01");
  expect(typedDate("2026/3/14", options)).toBe("2026-03-14");
  expect(typedDate("2026-03-14", { ...options, format: undefined })).toBe("2026-03-14");
});

test("a date in numbers is read with spaces around it, other separators, a fraction and an offset", () => {
  const texts = [
    " 2026-03-14 ",
    "2026.03.14",
    "2026 3 14",
    "2026-03-14T12:30:00.000",
    "2026-03-14T12:30+00:00",
    "03/14/2026 10:30",
    "2026-03-14  12:30",
    "March 1, 2026 10:31",
    "March 1, 29",
    "3/2/30",
  ];
  expect(texts.map((text) => typedDate(text, options))).toEqual([
    ...Array.from({ length: 7 }, () => "2026-03-14"),
    "2026-03-01",
    "2029-03-01",
    "2030-03-02",
  ]);
});

test("a text that names no date gives none", () => {
  const texts = [
    "",
    "  ",
    "soon",
    "2026-13-01",
    "2026-00-01",
    "2026-02-30",
    "2026-13",
    "20260230",
    "2026/2/30",
    "2026-03-14 24:10",
    "02/30/2026",
    "February 30, 2026",
    "2026.02.30",
    "Sat, 02/30/2026",
    "2/30/03",
    "2/30",
    "2/30/30",
    "Feb/30/2026",
    "Feb-30-2026",
    "February 30, 2026 10:30 +0000",
    "2026-02-30T20:30Z",
    "02 / 30 / 2026",
    "February 30, 02",
  ];
  expect(texts.map((text) => typedDate(text, options))).toEqual(texts.map(() => null));
});

test("a date out of bounds gives none, and the days of the bounds are in", () => {
  const bounds = { ...options, minDate: "2026-03-10", maxDate: "2026-03-20" };
  expect(typedDate("2026-03-09", bounds)).toBeNull();
  expect(typedDate("2026-03-10", bounds)).toBe("2026-03-10");
  expect(typedDate("2026-03-20", bounds)).toBe("2026-03-20");
  expect(typedDate("2026-03-21", bounds)).toBeNull();
});

test("the time is kept with withTime, midnight where the text has none, and refused past its end", () => {
  const timed = { ...options, format: "YYYY-MM-DD HH:mm", withTime: true };
  expect(typedDate("2026-03-14 12:30", timed)).toBe("2026-03-14 12:30:00");
  expect(typedDate("2026-03-14", timed)).toBe("2026-03-14 00:00:00");
  expect(typedDate("2026-03-14 12:60", timed)).toBeNull();
  expect(typedDate("2026-03-14 12:30:15", options)).toBe("2026-03-14");
});

test("the parser of the app reads the text in place of the format, and its answer keeps to the bounds", () => {
  const today = new Date(2026, 2, 14, 9, 30);
  const parser = (text: string) => (text === "today" ? today : null);
  expect(typedDate("today", { ...options, parser })).toBe("2026-03-14");
  expect(typedDate("today", { ...options, parser, withTime: true })).toBe("2026-03-14 09:30:00");
  expect(typedDate("2026-03-14", { ...options, parser })).toBeNull();
  expect(typedDate("today", { ...options, parser, maxDate: "2026-03-13" })).toBeNull();
  expect(typedDate("today", { ...options, parser: () => new Date(Number.NaN) })).toBeNull();
  expect(typedDate("today", { ...options, parser: () => undefined })).toBeNull();
});
