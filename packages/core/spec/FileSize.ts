import { expect } from "vite-plus/test";
import { exportedFunction, fixture, functionEntry, givesBackItsEntry } from "#/spec/fixtures.ts";
import type {
  About,
  ContractId,
  Fixture,
  FunctionEntry,
  FunctionSpec,
  PropsOf,
  Reference,
  Rendered,
} from "#/spec/format.ts";

const reference = {
  props: ["value", "unit", "unitSystem", "unitDisplay", "locale", "maximumFractionDigits"],
  parts: [],
  variables: [],
  exports: ["FileSize", "formatBytes"],
  factory: false,
} as const satisfies Reference;

type Given = PropsOf<"FileSize">;

const english = "en-US";

const inABox = (props: Given): Fixture =>
  fixture("Box", {}, [fixture("FileSize", { locale: english, ...props })]);

const place = 1;

const writtenBy =
  ({ root, update }: Rendered) =>
  (props: Given): string => {
    update(props, place);
    return root.textContent;
  };

type Case = readonly [value: unknown, options: Omit<Given, "value">, written: string];

const functionCases = (
  id: ContractId,
  about: About<typeof reference>,
  says: string,
  cases: readonly Case[],
): FunctionEntry<typeof reference> =>
  functionEntry({
    id,
    says,
    about,
    assert: ({ exports }) => {
      const formatBytes = exportedFunction(exports, "formatBytes");
      for (const [value, options, written] of cases) {
        expect(
          formatBytes(value, { locale: english, ...options }),
          `${String(value)} ${JSON.stringify(options)}`,
        ).toBe(written);
      }
    },
  });

const binary = { unitSystem: "binary" } as const;
const bit = { unit: "bit" } as const;
const long = { unitDisplay: "long" } as const;
const narrow = { unitDisplay: "narrow" } as const;

export const fileSizeSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "FileSize.value.text",
      says: "a number of bytes is written with its unit, in no element of its own",
      about: "prop value",
      fixture: inABox({ value: 1450 }),
      assert: (rendered) => {
        expect(rendered.root.textContent, "at first").toBe("1.45 kB");
        expect(rendered.root.childElementCount, "elements").toBe(0);
        expect(writtenBy(rendered)({ value: 3_200_000_000 }), "another").toBe("3.2 GB");
      },
      status: "holds",
    },
    {
      id: "FileSize.value.no-number",
      says: "no value, or one that is not finite, writes nothing, and a number after it is written",
      about: "prop value",
      fixture: inABox({}),
      assert: (rendered) => {
        const written = writtenBy(rendered);
        expect(rendered.root.textContent, "no value").toBe("");
        expect(written({ value: 0 }), "zero").toBe("0 byte");
        for (const value of [Number.NaN, Number.POSITIVE_INFINITY, undefined]) {
          expect(written({ value }), String(value)).toBe("");
        }
        expect(written({ value: 1450 }), "a number again").toBe("1.45 kB");
      },
      status: "holds",
    },
    {
      id: "FileSize.options.change",
      says: "each option changes the text when it is given, and taking it back brings its default back",
      about: "prop unitSystem",
      fixture: inABox({ value: 1450 }),
      assert: (rendered) => {
        const written = writtenBy(rendered);
        expect(written({ unitSystem: "binary" }), "unitSystem").toBe("1.42 KiB");
        expect(written({ unitSystem: undefined, unit: "bit" }), "unit").toBe("1.45 kb");
        expect(written({ unit: undefined, unitDisplay: "long" }), "unitDisplay").toBe(
          "1.45 kilobytes",
        );
        expect(
          written({ unitDisplay: undefined, maximumFractionDigits: 0 }),
          "maximumFractionDigits",
        ).toBe("1 kB");
        expect(
          written({ maximumFractionDigits: undefined, locale: "de-DE" }).replace(/\s/, " "),
          "locale",
        ).toBe("1,45 kB");
        expect(written({ locale: english }), "every default").toBe("1.45 kB");
      },
      status: "holds",
    },
    {
      id: "FileSize.statics.extend-with-props",
      says: "FileSize.extend gives back the entry it is given, and FileSize.withProps gives a FileSize whose unset props are the ones it fixes, the caller's winning",
      about: "export FileSize",
      fixture: fixture("Box"),
      assert: ({ beside, container, exports }) => {
        givesBackItsEntry(exports, "FileSize");
        const withProps = { unitSystem: "binary" };
        const size = { value: 1450, locale: english };
        const fixed = beside({ ...fixture("FileSize", size), withProps });
        expect(container.textContent, "fixed").toBe("1.42 KiB");
        fixed.update({ unitSystem: "decimal" });
        expect(container.textContent, "the caller's").toBe("1.45 kB");
      },
      status: "holds",
      decision: "Q505",
    },
    {
      id: "FileSize.theme.defaults",
      says: "a theme's defaultProps of FileSize fill the props a FileSize is given none of, and its own win",
      about: "export FileSize",
      fixture: {
        ...inABox({ value: 1450 }),
        provider: {
          props: {
            theme: { components: { FileSize: { defaultProps: { unitSystem: "binary" } } } },
          },
        },
      },
      assert: (rendered) => {
        expect(rendered.root.textContent, "the theme's").toBe("1.42 KiB");
        expect(writtenBy(rendered)({ unitSystem: "decimal" }), "its own").toBe("1.45 kB");
      },
      status: "holds",
    },
    functionCases(
      "FileSize.unit-system.decimal",
      "prop unitSystem",
      "without a unitSystem formatBytes divides by 1000 until the number is below 1000, and rounds after it picks the unit",
      [
        [0, {}, "0 byte"],
        [0.5, {}, "0.5 byte"],
        [512, {}, "512 byte"],
        [999, {}, "999 byte"],
        [1000, {}, "1 kB"],
        [1450, {}, "1.45 kB"],
        [999_999, {}, "1,000 kB"],
        [1_000_000, {}, "1 MB"],
        [3_200_000_000, { unitSystem: "decimal" }, "3.2 GB"],
        [10 ** 12, {}, "1 TB"],
        [10 ** 15 - 1, {}, "1,000 TB"],
        [10 ** 15, {}, "1 PB"],
      ],
    ),
    functionCases(
      "FileSize.unit-system.binary",
      "prop unitSystem",
      "unitSystem binary divides by 1024 and writes the binary units",
      [
        [0, binary, "0 B"],
        [1023, binary, "1,023 B"],
        [1024, binary, "1 KiB"],
        [1450, binary, "1.42 KiB"],
        [1024 ** 2, binary, "1 MiB"],
        [1024 ** 3, binary, "1 GiB"],
        [1024 ** 4, binary, "1 TiB"],
        [1024 ** 5 - 1, binary, "1,024 TiB"],
        [1024 ** 5, binary, "1 PiB"],
      ],
    ),
    functionCases("FileSize.unit.bit", "prop unit", "unit bit writes bits, not bytes", [
      [1, bit, "1 bit"],
      [8_000_000, bit, "8 Mb"],
      [1, { ...bit, ...binary }, "1 bit"],
      [1450, { ...bit, ...binary }, "1.42 Kibit"],
      [1450, { ...bit, ...binary, ...long }, "1.42 kibibits"],
      [1450, { unit: "byte" }, "1.45 kB"],
      [1450, { unit: undefined }, "1.45 kB"],
    ]),
    functionCases(
      "FileSize.unit-display.words",
      "prop unitDisplay",
      "unitDisplay long writes the unit as a word, in the singular for the number 1 as it is shown, narrow leaves the space out, and short does neither",
      [
        [1450, long, "1.45 kilobytes"],
        [512, long, "512 bytes"],
        [1, long, "1 byte"],
        [0, { ...binary, ...long }, "0 bytes"],
        [1, { ...binary, ...long }, "1 byte"],
        [1450, { ...binary, ...long }, "1.42 kibibytes"],
        [1024, { ...binary, ...long }, "1 kibibyte"],
        [-1024, { ...binary, ...long }, "-1 kibibyte"],
        [1025, { ...binary, ...long }, "1 kibibyte"],
        [1029.12, { ...binary, ...long }, "1.01 kibibytes"],
        [1450, narrow, "1.45kB"],
        [1450, { ...binary, ...narrow }, "1.42KiB"],
        [1450, { unitDisplay: "short" }, "1.45 kB"],
      ],
    ),
    functionEntry({
      id: "FileSize.locale.number",
      says: "locale writes the number and places the unit as its language does, a binary unit keeps its English name, and a text that is no language tag counts as no locale",
      about: "prop locale",
      assert: ({ exports }) => {
        const formatBytes = exportedFunction(exports, "formatBytes");
        const written = (value: number, options: Given) =>
          String(formatBytes(value, options)).replaceAll(/\s/g, " ");
        expect(written(1450, { locale: "de-DE" }), "de-DE").toBe("1,45 kB");
        expect(written(1450, { locale: "de-DE", ...long }), "de-DE long").toBe("1,45 Kilobyte");
        expect(written(1450, { locale: "de-DE", ...binary }), "de-DE binary").toBe("1,42 KiB");
        expect(written(1450, { locale: "de-DE", ...binary, ...long }), "binary long").toBe(
          "1,42 kibibytes",
        );
        const [first] = new Intl.NumberFormat("he-IL", {
          style: "unit",
          unit: "kilobyte",
        }).formatToParts(1);
        expect(
          written(1024, { locale: "he-IL", ...binary }).startsWith("KiB"),
          "the unit before the number where the engine's Hebrew puts it",
        ).toBe(first?.type === "unit");
        const machine = new Intl.NumberFormat(undefined, {
          style: "unit",
          unit: "kilobyte",
          unitDisplay: "long",
        }).format(1.45);
        expect(formatBytes(1450, long), "no locale").toBe(machine);
        for (const locale of ["", "d", "de-", "not a language"]) {
          expect(formatBytes(1450, { ...long, locale }), JSON.stringify(locale)).toBe(machine);
        }
      },
    }),
    functionCases(
      "FileSize.maximum-fraction-digits.rounding",
      "prop maximumFractionDigits",
      "maximumFractionDigits is the most digits after the decimal point, and formatBytes writes no zero to fill them, and one outside 0 to 100 takes the nearest of the two, and NaN counts as none",
      [
        [1450, { maximumFractionDigits: 0 }, "1 kB"],
        [1450, { maximumFractionDigits: 1 }, "1.5 kB"],
        [1_234_567, { maximumFractionDigits: 4 }, "1.2346 MB"],
        [1400, { maximumFractionDigits: 3 }, "1.4 kB"],
        [1450, { maximumFractionDigits: -1 }, "1 kB"],
        [1_234_567, { maximumFractionDigits: 101 }, "1.234567 MB"],
        [1_234_567, { maximumFractionDigits: Number.POSITIVE_INFINITY }, "1.234567 MB"],
        [1_234_567, { maximumFractionDigits: Number.NaN }, "1.23 MB"],
      ],
    ),
    functionCases(
      "FileSize.format-bytes.negative",
      "export formatBytes",
      "a negative number picks its unit by its size and keeps its sign",
      [
        [-1450, {}, "-1.45 kB"],
        [-1450, binary, "-1.42 KiB"],
      ],
    ),
    functionCases(
      "FileSize.format-bytes.not-finite",
      "export formatBytes",
      "a value that is not a finite number gives an empty text",
      [
        [Number.NaN, {}, ""],
        [Number.POSITIVE_INFINITY, {}, ""],
        [Number.NEGATIVE_INFINITY, {}, ""],
        [undefined, {}, ""],
      ],
    ),
    functionCases(
      "FileSize.format-bytes.largest-unit",
      "export formatBytes",
      "a number past the largest unit, petabytes or terabits, stays in that unit",
      [
        [10 ** 18, {}, "1,000 PB"],
        [1024 ** 6, binary, "1,024 PiB"],
        [10 ** 15, bit, "1,000 Tb"],
        [1024 ** 5, { ...bit, ...binary }, "1,024 Tibit"],
      ],
    ),
  ],
};
