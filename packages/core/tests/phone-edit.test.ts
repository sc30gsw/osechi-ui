import { expect, test } from "vite-plus/test";
import { phoneCountries } from "#/src/phone-countries.ts";
import {
  editedPhone,
  type Phone,
  type PhoneEdit,
  type PhoneRules,
  shownText,
} from "#/src/phone-edit.ts";
import { detectCountry } from "#/src/phone-number.ts";
import {
  detectedAgain,
  phoneAtTheStart,
  phoneOfTheApp,
  valueOf,
  type ValueRules,
  withAnOfferedCountry,
  withCountry,
} from "#/src/phone-value.ts";

type Rules = PhoneRules & ValueRules;

const rulesOf = (given: Partial<Rules> = {}): Rules => {
  const { countries = phoneCountries } = given;
  return {
    countries,
    detect: (number) => detectCountry(number, countries),
    international: true,
    national: false,
    nationalPrefixBehavior: "auto",
    withCountryAutoDetect: false,
    withExtension: false,
    ...given,
  };
};

const countryOf = (code: string) => {
  const country = phoneCountries.find(({ iso2 }) => iso2 === code);
  if (country === undefined) throw new Error(`There is no country ${code}.`);
  return country;
};

const start = (code: string | undefined, rules: Rules, value?: string) =>
  phoneAtTheStart(value, code, rules);

const marked = (text: string): Pick<PhoneEdit, "text" | "caret"> => ({
  text: text.replace("|", ""),
  caret: text.indexOf("|"),
});

const field = (phone: Phone, caret: number, rules: Rules) => {
  const text = shownText(phone, rules.international);
  return `${text.slice(0, caret)}|${text.slice(caret)}`;
};

function edit(phone: Phone, text: string, rules: Rules, made: Partial<PhoneEdit> = {}) {
  const next = editedPhone(phone, { ...marked(text), replacesAll: false, ...made }, rules);
  return { phone: next.phone, field: field(next.phone, next.caret, rules) };
}

const typed = (phone: Phone, keys: string, rules: Rules) =>
  Array.from(keys).reduce(
    (now, key) => edit(now, `${shownText(now, rules.international)}${key}|`, rules).phone,
    phone,
  );

const pasted = (code: string | undefined, text: string, rules: Rules) =>
  edit(start(code, rules), `${text}|`, rules, { replacesAll: true }).phone;

const valueAndCountry = (phone: Phone, rules: Rules) => [
  valueOf(phone, rules.national),
  phone.country?.iso2,
];

test.each([
  ["+1 (202) 5559|-1234", undefined, "+1 (202) 555-9|123"],
  ["+1 (202| 555-1234", "back", "+1 (20|5) 551-234"],
  ["+1 (202|555-1234", "ahead", "+1 (202|) 551-234"],
  ["+1 (|02) 555-1234", "back", "+1| (025) 551-234"],
  ["+1 (202) 555-123|", "back", "+1 (202) 555-123|"],
] as const)("%s erased %s leaves %s", (text, erases, left) => {
  const rules = rulesOf();
  expect(edit(start("us", rules, "+12025551234"), text, rules, { erases }).field).toBe(left);
});

test("erasing the space after the dial code erases its digit, and then only + stays", () => {
  const rules = rulesOf();
  const { phone, field: shown } = edit(start("us", rules), "+1|", rules, { erases: "back" });
  expect([shown, valueOf(phone, false)]).toEqual(["+|", "+"]);
  expect(edit(phone, "|", rules, { erases: "back" }).field).toBe("|");
});

test("a prefix dropped by an erasure leaves the caret past the dial code", () => {
  const rules = rulesOf();
  const british = start("gb", rules, "+442071234567");
  const text = "+44 |071 234567";
  expect(edit(british, text, rules, { erases: "back" }).field).toBe("+44| 7123 4567");
  const once = edit(british, text, rules, { erases: "ahead" });
  expect(once.field).toBe("+44| 7123 4567");
  const twice = edit(once.phone, "+44|7123 4567", rules, { erases: "ahead" });
  expect([twice.field, ...valueAndCountry(twice.phone, rules)]).toEqual([
    "+44| 1234 567",
    "+441234567",
    "gb",
  ]);
});

test("digits typed before the dial code go on after it", () => {
  const rules = rulesOf();
  const first = edit(start("us", rules), "2|+1 ", rules);
  expect(first.field).toBe("+1 |");
  expect(valueOf(typed(first.phone, "025551234", rules), false)).toBe("+1025551234");
});

test("a letter changes nothing", () => {
  const rules = rulesOf();
  const phone = start("us", rules, "+1202");
  expect(edit(phone, "+1 (202a|", rules).phone.number).toBe("+1202");
});

test("a typed or pasted number with + changes the country, also without auto-detection", () => {
  const rules = rulesOf();
  expect(valueAndCountry(pasted("us", "+44 7911 123456", rules), rules)).toEqual([
    "+447911123456",
    "gb",
  ]);
  expect(valueAndCountry(typed(pasted("us", "+", rules), "811", rules), rules)).toEqual([
    "+811",
    "jp",
  ]);
});

test("the area code changes a country only with auto-detection, and never one the user picked", () => {
  const rules = rulesOf({ withCountryAutoDetect: true });
  const canadian = ["+1204", "ca"];
  expect(valueAndCountry(typed(start("us", rules), "204", rules), rules)).toEqual(canadian);
  expect(valueAndCountry(typed(start("us", rulesOf()), "204", rulesOf()), rules)).toEqual([
    "+1204",
    "us",
  ]);
  const picked = withCountry(start("ca", rules), countryOf("us"), false);
  expect(valueAndCountry(typed(picked, "204", rules), rules)).toEqual(["+1204", "us"]);
  expect(valueAndCountry(typed(start(undefined, rules), "+1204", rules), rules)).toEqual(canadian);
});

test.each([
  ["gb", "07911123456", "auto", "+447911123456"],
  ["gb", "07911123456", "preserve", "+440791112345"],
  ["ru", "89123456789", "auto", "+79123456789"],
  ["kz", "87012345678", "auto", "+77012345678"],
  ["kz", "77012345678", "auto", "+77012345678"],
  ["kz", "7012345678", "auto", "+77012345678"],
  ["us", "12025551234", "auto", "+12025551234"],
] as const)("in %s a pasted %s with %s is %s", (code, text, nationalPrefixBehavior, value) => {
  const rules = rulesOf({ nationalPrefixBehavior });
  expect(valueOf(pasted(code, text, rules), false)).toBe(value);
});

test("a prefix typed first is kept until the number is too long for it with auto, and goes at once with strip", () => {
  const auto = rulesOf();
  expect(valueOf(typed(start("ru", auto), "8912345678", auto), false)).toBe("+78912345678");
  expect(valueOf(typed(start("ru", auto), "89123456789", auto), false)).toBe("+79123456789");
  const strip = rulesOf({ nationalPrefixBehavior: "strip" });
  expect(valueOf(typed(start("ru", strip), "8", strip), false)).toBe("+7");
  expect(valueOf(typed(start("ru", strip), "88", strip), false)).toBe("+78");
});

test("an extension keeps its digits, and the caret moves inside it", () => {
  const rules = rulesOf({ withExtension: true });
  const phone = start("us", rules, "+12025551234x12");
  expect(edit(phone, "+1 (202) 555-1234 x13|2", rules).field).toBe("+1 (202) 555-1234 x13|2");
  expect(valueOf(edit(phone, "+1 (202) 555-1234 x|", rules).phone, false)).toBe("+12025551234x");
});

test("a national value leaves out the dial code, and has none of it while only that is typed", () => {
  const rules = rulesOf({ national: true });
  expect(shownText(start("us", rules), true)).toBe("+1 ");
  expect(valueAndCountry(typed(start("us", rules), "202", rules), rules)).toEqual(["202", "us"]);
  expect(shownText(start("us", rules, "202"), true)).toBe("+1 (202");
  expect(valueAndCountry(typed(start(undefined, rules), "202", rules), rules)).toEqual([
    "202",
    undefined,
  ]);
});

test.each(["+447911123456", "+99", "+"])(
  "a national value of %s, whose country is not in the list, is empty",
  (text) => {
    const countries = [countryOf("us"), countryOf("ca")];
    const rules = rulesOf({ national: true, countries });
    const phone = pasted(undefined, text, rules);
    expect([shownText(phone, true), ...valueAndCountry(phone, rules)]).toEqual([
      text,
      "",
      undefined,
    ]);
  },
);

test("a value of the app chooses its country, unless its dial code fits the chosen one and nothing tells them apart", () => {
  const rules = rulesOf();
  const canadian = start("ca", rules);
  expect(valueAndCountry(phoneOfTheApp("+1", canadian, rules), rules)).toEqual(["+1", "ca"]);
  expect(valueAndCountry(phoneOfTheApp("+1212", canadian, rules), rules)).toEqual(["+1212", "us"]);
  expect(valueAndCountry(phoneOfTheApp("", canadian, rules), rules)).toEqual(["", "ca"]);
});

test("another resolveCountry changes the country only when it gives another one", () => {
  const before = rulesOf();
  const toCanada = rulesOf({
    detect: (number) => detectCountry(number, phoneCountries, () => "ca"),
  });
  const phone = start("us", before, "+1");
  expect(detectedAgain(phone, before, toCanada).country?.iso2).toBe("ca");
  expect(detectedAgain(phone, before, rulesOf())).toBe(phone);
});

test("a national number keeps its digits when its country leaves the list", () => {
  const rules = rulesOf({ national: true });
  const next = withAnOfferedCountry(start("us", rules, "202"), {
    ...rules,
    countries: [countryOf("jp")],
  });
  expect([next.number, next.country?.iso2]).toEqual(["+81202", "jp"]);
});
