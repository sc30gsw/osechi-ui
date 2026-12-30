import { expect } from "vite-plus/test";
import { unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "allowNegative",
    "decimalScale",
    "decimalSeparator",
    "fixedDecimalScale",
    "prefix",
    "suffix",
    "thousandSeparator",
    "thousandsGroupStyle",
    "value",
  ],
  parts: ["root"],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const given = (props: Props) => unbuilt("NumberFormatter", { value: 1234.5, ...props });

type Case = readonly [props: Props, text: string];

function expectTexts(
  { root, update }: { root: HTMLElement; update: (props: Props) => void },
  cases: readonly Case[],
): void {
  for (const [props, text] of cases) {
    update(props);
    expect(root.textContent, JSON.stringify(props)).toBe(text);
  }
}

export const numberFormatterSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "NumberFormatter",
      reference,
      fixture: given,
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("NumberFormatter", given).filter(
      ({ id }) => id !== "NumberFormatter.unstyled.look",
    ),
    {
      id: "NumberFormatter.root.no-look",
      says: "the root has its stable class alone, with unstyled or without, since the text around it gives its look",
      about: "every part",
      fixture: given({}),
      assert: ({ root, update, classOf }) => {
        expect([...root.classList], "classes").toEqual([classOf({ part: "root" })]);
        update({ unstyled: true });
        expect([...root.classList], "classes, unstyled").toEqual([classOf({ part: "root" })]);
      },
      status: "holds",
    },
    {
      id: "NumberFormatter.value.forms",
      says: "value is a number or its text, shown in a span with no exponent; text around the digits is left out, and NaN, an infinity or an empty text shows nothing",
      about: "prop value",
      fixture: given({}),
      assert: (rendered) => {
        expect(rendered.root.localName, "root").toBe("span");
        expectTexts(rendered, [
          [{ value: 0 }, "0"],
          [{ value: -12.5 }, "-12.5"],
          [{ value: "007.90" }, "007.90"],
          [{ value: 1e21 }, "1000000000000000000000"],
          [{ value: 1.5e-7 }, "0.00000015"],
          [{ value: "1.5e3" }, "1500"],
          [{ value: "about 12 kg" }, "12"],
          [{ value: Number.NaN }, ""],
          [{ value: Number.POSITIVE_INFINITY }, ""],
          [{ value: "" }, ""],
        ]);
      },
      status: "holds",
    },
    {
      id: "NumberFormatter.value.undefined",
      says: "with no value nothing renders, not even the span",
      about: "prop value",
      fixture: unbuilt("Box", {}, [unbuilt("NumberFormatter", { value: undefined })]),
      assert: ({ root }) => {
        expect(root.childElementCount).toBe(0);
      },
      status: "holds",
    },
    {
      id: "NumberFormatter.allow-negative.off",
      says: "allowNegative={false} drops the minus sign, and a prefix that starts with one gets no second one",
      about: "prop allowNegative",
      fixture: given({ value: -5 }),
      assert: (rendered) => {
        expectTexts(rendered, [
          [{}, "-5"],
          [{ allowNegative: false }, "5"],
          [{ allowNegative: true, prefix: "-" }, "-5"],
        ]);
      },
      status: "holds",
    },
    {
      id: "NumberFormatter.decimal-scale.rounds",
      says: "decimalScale rounds to that many decimals, however long the whole part is, and adds none",
      about: "prop decimalScale",
      fixture: given({}),
      assert: (rendered) => {
        expectTexts(rendered, [
          [{ value: 1.23456, decimalScale: 2 }, "1.23"],
          [{ value: 1.5 }, "1.5"],
          [{ value: 99.999 }, "100.00"],
          [{ value: "99999999999999999999.999" }, "100000000000000000000.00"],
          [{ value: 2.5, decimalScale: 0 }, "3"],
          [{ value: ".96", decimalScale: 1 }, "1.0"],
        ]);
      },
      status: "holds",
    },
    {
      id: "NumberFormatter.fixed-decimal-scale.fills",
      says: "fixedDecimalScale fills the decimals with zeros up to decimalScale, and does nothing without one",
      about: "prop fixedDecimalScale",
      fixture: given({ value: 1.5, fixedDecimalScale: true }),
      assert: (rendered) => {
        expectTexts(rendered, [
          [{}, "1.5"],
          [{ decimalScale: 2 }, "1.50"],
          [{ value: 3 }, "3.00"],
          [{ fixedDecimalScale: false }, "3"],
        ]);
      },
      status: "holds",
    },
    {
      id: "NumberFormatter.prefix.after-sign",
      says: "prefix comes after the minus sign and before the digits",
      about: "prop prefix",
      fixture: given({ prefix: "$ " }),
      assert: (rendered) => {
        expectTexts(rendered, [
          [{ value: 10 }, "$ 10"],
          [{ value: -10 }, "-$ 10"],
          [{ value: "-$ 10" }, "-$ 10"],
        ]);
      },
      status: "holds",
    },
    {
      id: "NumberFormatter.suffix.after",
      says: "suffix comes after the digits",
      about: "prop suffix",
      fixture: given({ value: 10, suffix: " USD" }),
      assert: (rendered) => {
        expectTexts(rendered, [
          [{}, "10 USD"],
          [{ value: "12 USD" }, "12 USD"],
        ]);
      },
      status: "holds",
    },
    {
      id: "NumberFormatter.thousand-separator.given",
      says: "thousandSeparator groups the digits before the decimals: true writes a comma, and false, an empty text or no thousandSeparator leaves them ungrouped",
      about: "prop thousandSeparator",
      fixture: given({ value: 1234567.891 }),
      assert: (rendered) => {
        expectTexts(rendered, [
          [{}, "1234567.891"],
          [{ thousandSeparator: true }, "1,234,567.891"],
          [{ thousandSeparator: " " }, "1 234 567.891"],
          [{ thousandSeparator: "" }, "1234567.891"],
          [{ thousandSeparator: false }, "1234567.891"],
        ]);
      },
      status: "holds",
    },
    {
      id: "NumberFormatter.decimal-separator.given",
      says: "decimalSeparator stands before the decimals",
      about: "prop decimalSeparator",
      fixture: given({ value: 1234567.5, decimalSeparator: ",", thousandSeparator: "." }),
      assert: (rendered) => {
        expectTexts(rendered, [
          [{}, "1.234.567,5"],
          [{ value: "1.234,5 kg" }, "1.234,5"],
        ]);
      },
      status: "holds",
    },
    {
      id: "NumberFormatter.thousands-group-style.sizes",
      says: "thousandsGroupStyle groups by 3, by 3 and then 2, by 4, or not at all",
      about: "prop thousandsGroupStyle",
      fixture: given({ value: "123456789", thousandSeparator: true }),
      assert: (rendered) => {
        expectTexts(rendered, [
          [{}, "123,456,789"],
          [{ thousandsGroupStyle: "lakh" }, "12,34,56,789"],
          [{ thousandsGroupStyle: "wan" }, "1,2345,6789"],
          [{ thousandsGroupStyle: "none" }, "123456789"],
          [{ thousandsGroupStyle: "thousand" }, "123,456,789"],
        ]);
      },
      status: "holds",
    },
  ],
};
