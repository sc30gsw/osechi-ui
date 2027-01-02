import { expect, test } from "vite-plus/test";
import { offeredCountries, phoneCountries, searchedCountries } from "#/src/phone-countries.ts";

const codes = (countries: readonly { readonly iso2: string }[]) =>
  countries.map(({ iso2 }) => iso2);

test("each country is there once, with a dial code of one to four digits and a format with room for digits", () => {
  expect(new Set(codes(phoneCountries)).size).toBe(phoneCountries.length);
  for (const { iso2, name, dialCode, format, areaCodes } of phoneCountries) {
    expect(iso2).toMatch(/^[a-z]{2}$/);
    expect(name).not.toBe("");
    expect(dialCode).toMatch(/^\d{1,4}$/);
    expect(format, iso2).toMatch(/^[. ()-]*\.[. ()-]*$/);
    expect(areaCodes?.every((areaCode) => /^\d+$/.test(areaCode)) ?? true, iso2).toBe(true);
  }
});

test("a country has its format, its area codes and the prefix of its national numbers", () => {
  expect(phoneCountries.find(({ iso2 }) => iso2 === "kz")).toEqual({
    name: "Kazakhstan",
    iso2: "kz",
    dialCode: "7",
    format: "... ...-..-..",
    priority: 1,
    areaCodes: ["7"],
    nationalPrefix: "8",
  });
  expect(phoneCountries.find(({ iso2 }) => iso2 === "af")).toEqual({
    name: "Afghanistan",
    iso2: "af",
    dialCode: "93",
    format: "... ... ... ... ..",
    priority: 0,
    areaCodes: null,
    nationalPrefix: undefined,
  });
});

test("onlyCountries gives the list and its order, excludeCountries leaves some out, and the preferred ones stand apart once", () => {
  const { countries, preferred, others } = offeredCountries({
    onlyCountries: ["JP", "us", "fr", "us", "zz"],
    excludeCountries: ["FR"],
    preferredCountries: ["us", "US", "fr"],
  });
  expect(codes(countries)).toEqual(["jp", "us"]);
  expect(codes(preferred)).toEqual(["us"]);
  expect(codes(others)).toEqual(["jp"]);
  expect(offeredCountries({ onlyCountries: [] }).countries).toEqual(phoneCountries);
});

test("a search finds names, labels, the two letters and dial codes, the nearest dial code first", () => {
  const find = (search: string) => codes(searchedCountries(phoneCountries, search));
  expect(find(" united k")).toEqual(["gb"]);
  expect(find("+44").slice(0, 2)).toEqual(["gb", "je"]);
  expect(find("81")[0]).toBe("jp");
  expect(find("de")).toContain("de");
  expect(find("+")).toEqual(codes(phoneCountries));
  expect(
    codes(searchedCountries(phoneCountries, "日本", ({ iso2 }) => (iso2 === "jp" ? "日本" : ""))),
  ).toEqual(["jp"]);
});
