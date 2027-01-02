import { expect, test } from "vite-plus/test";
import { phoneCountries } from "#/src/phone-countries.ts";
import {
  detectCountry,
  numberText,
  phoneText,
  readNumber,
  withinFormat,
  withoutDialCode,
} from "#/src/phone-number.ts";

const countryOf = (code: string) => {
  const country = phoneCountries.find(({ iso2 }) => iso2 === code);
  if (country === undefined) throw new Error(`There is no country ${code}.`);
  return country;
};

const detected = (number: string, resolve?: () => string | undefined) => {
  const found = detectCountry(number, phoneCountries, resolve);
  return found && [found.country.iso2, found.byResolver];
};

test.each([
  ["+12025551234", "us", "+1 (202) 555-1234"],
  ["+1202", "us", "+1 (202"],
  ["+1", "us", "+1 "],
  ["+", "us", "+"],
  ["", "us", ""],
  ["+4479", "us", "+4479"],
  ["+120255512349999", "us", "+1 (202) 555-1234"],
])("%s of %s reads %s", (number, code, text) => {
  expect(numberText(number, countryOf(code))).toBe(text);
});

test("without a country a number stays as it is", () => {
  expect(phoneText({ number: "+12", extension: "3" }, null)).toBe("+12 x3");
});

test("an extension is read after the first x, only where one is taken", () => {
  expect(readNumber("+1 202 X1-2", true)).toEqual({ number: "+1 202", extension: "12" });
  expect(readNumber("+1 202x", true)).toEqual({ number: "+1 202", extension: "" });
  expect(readNumber("+1 202x12", false)).toEqual({ number: "+1 202x12", extension: undefined });
});

test("digits past the format go, and another dial code keeps them", () => {
  expect(withinFormat("+1202555123499", countryOf("us"))).toBe("+12025551234");
  expect(withinFormat("+447911123456789", countryOf("us"))).toBe("+447911123456789");
});

test("the dial code leaves the text with its space", () => {
  expect(withoutDialCode("+1 (202", countryOf("us"))).toBe("(202");
  expect(withoutDialCode("+1 ", countryOf("us"))).toBe("");
});

test("the longest dial code, then the area code, then the priority choose the country", () => {
  expect(detected("+12045551234")).toEqual(["ca", false]);
  expect(detected("+1")).toEqual(["us", false]);
  expect(detected("+1268")).toEqual(["ag", false]);
  expect(detected("+77012345678")).toEqual(["kz", false]);
  expect(detected("+79012345678")).toEqual(["ru", false]);
  expect(detected("+")).toBeUndefined();
  expect(detected("+999")).toBeUndefined();
});

test("resolveCountry chooses only among countries that share the dial code", () => {
  expect(detected("+1", () => "CA")).toEqual(["ca", true]);
  expect(detected("+1", () => "fr")).toEqual(["us", false]);
  expect(detected("+81", () => "us")).toEqual(["jp", false]);
});
