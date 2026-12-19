import * as fc from "fast-check";
import { tokenValues } from "../../../scripts/tokens";
import { LIBRARY_CLASS_PREFIX } from "#/build-pipeline.mjs";
import {
  baseKey,
  breakpoints,
  canonicalOf,
  type CssWideKeyword,
  cssWideKeywords,
  type ResponsiveKey,
  responsiveKeys,
  stylePropClass,
  type StylePropName,
  stylePropNames,
  stylePropTable,
} from "#/src/style-prop-table.ts";
import {
  classProp,
  type ConsumerStyle,
  type Declaration,
  type DeclaredStyleProp,
  type DrawnDeclaration,
  type PartClassToken,
  type StylePropCase,
} from "#/tests/consumer-props.ts";

type Kept = DeclaredStyleProp["kept"][ResponsiveKey];
type Drawn = { value: string | number | null; kept: Kept };

const consumerOverride = "7px";
const stylesOverride = "9px";

function customPropertyOf(name: StylePropName): string {
  return `--${stylePropClass(canonicalOf(name), baseKey)}`;
}

export const consumerToken = fc
  .stringMatching(/^[a-z][a-z0-9-]{0,8}$/)
  .filter((token) => !token.startsWith(LIBRARY_CLASS_PREFIX) && !token.startsWith("osechi"));

const writtenAs = fc.constantFrom("string", "array item", "object key");

export const classTokens = fc.uniqueArray(
  fc.record({ token: consumerToken, applied: fc.boolean(), writtenAs }),
  { maxLength: 6, selector: ({ token }) => token },
);

export const inAnyCase = (name: string) =>
  fc
    .array(fc.boolean(), { minLength: name.length, maxLength: name.length })
    .map((upper) =>
      name.replace(/./g, (at, index: number) => (upper[index] ? at.toUpperCase() : at)),
    );

export const ownAttributeKeys = [
  "aria-disabled",
  "aria-busy",
  "aria-hidden",
  "aria-live",
  "aria-label",
  "role",
  "type",
  "id",
] as const;

export const unwrittenAttributeValues: readonly unknown[] = [
  undefined,
  null,
  { nested: 1 },
  ["item"],
];

const unwrittenAttributeValue: fc.Arbitrary<unknown> = fc.constantFrom(...unwrittenAttributeValues);

export const stringAttributes = fc
  .tuple(
    fc.record(
      {
        id: consumerToken,
        title: consumerToken,
        "aria-label": consumerToken,
        "data-state": consumerToken,
      },
      { requiredKeys: [] },
    ),
    fc.option(fc.tuple(inAnyCase("aria-labelledby"), consumerToken), { nil: undefined }),
  )
  .map(([attributes, labelledBy]): Readonly<Record<string, string>> =>
    labelledBy === undefined ? attributes : { ...attributes, [labelledBy[0]]: labelledBy[1] },
  );

export type PartAttributeCase = {
  readonly part: string;
  readonly lowerValue: string;
  readonly upperValue: unknown;
  readonly consumerKey: string;
  readonly consumerValue: string;
  readonly ownOverrides: readonly (readonly [
    canonical: string,
    writtenKey: string,
    value: unknown,
  ])[];
};

export function partAttributeCases(
  parts: readonly string[],
  ownKeysByPart: Readonly<Record<string, readonly string[]>>,
): fc.Arbitrary<PartAttributeCase[]> {
  return fc.tuple(
    ...parts.map((part) => {
      const ownKeys = ownKeysByPart[part] ?? [];
      return fc.record({
        part: fc.constant(part),
        lowerValue: consumerToken,
        upperValue: unwrittenAttributeValue,
        consumerKey: fc.constantFrom("data-part-attr", "title"),
        consumerValue: consumerToken,
        ownOverrides: fc
          .subarray([...ownKeys], { maxLength: Math.min(3, ownKeys.length) })
          .chain((chosen) =>
            fc.tuple(
              ...chosen.map((canonical) =>
                fc.tuple(
                  fc.constant(canonical),
                  inAnyCase(canonical),
                  fc.oneof(consumerToken, unwrittenAttributeValue),
                ),
              ),
            ),
          ),
      });
    }),
  );
}

export function partClassTokens(parts: string[]): fc.Arbitrary<PartClassToken[]> {
  return fc.uniqueArray(
    fc.record({
      target: fc.constantFrom(...parts, classProp),
      token: consumerToken,
      applied: fc.boolean(),
      writtenAs,
    }),
    { maxLength: 12, selector: ({ token }) => token },
  );
}

const valueOfAConsumerDeclaration = {
  color: fc.constantFrom("red", "blue", "green"),
  "margin-top": fc.integer({ min: 1, max: 9 }).map((pixels) => `${pixels}px`),
  "--consumer-gap": fc.integer({ min: 1, max: 9 }).map((pixels) => `${pixels}px`),
};

function consumerDeclarations(absentValues: boolean): fc.Arbitrary<DrawnDeclaration[]> {
  return fc
    .tuple(
      ...Object.entries(valueOfAConsumerDeclaration).map(([property, value]) =>
        fc.option(
          (absentValues ? fc.oneof(value, fc.constantFrom(undefined, null)) : value).map(
            (written): DrawnDeclaration => [property, written],
          ),
          { nil: undefined },
        ),
      ),
    )
    .map((declarations) => declarations.filter((found) => found !== undefined));
}

export function declarationsByPart(
  parts: string[],
): fc.Arbitrary<Record<string, DrawnDeclaration[]>> {
  return fc
    .tuple(
      ...parts.map((part) =>
        fc.option(
          consumerDeclarations(true).map((declarations): [string, DrawnDeclaration[]] => [
            part,
            declarations,
          ]),
          { nil: undefined },
        ),
      ),
    )
    .map((entries) => Object.fromEntries(entries.filter((entry) => entry !== undefined)));
}

export const consumerStyles: fc.Arbitrary<ConsumerStyle> = fc.option(
  fc.oneof(
    consumerDeclarations(true).map((declarations) => ({
      declarations,
      writtenAs: "object" as const,
    })),
    consumerDeclarations(false).map((declarations) => ({
      declarations,
      writtenAs: "string" as const,
    })),
  ),
  { nil: undefined },
);

const tokens = tokenValues();
const passedThrough = ["unset", " Unset ", "3px"];
const writtenKeywords: [written: string, keyword: CssWideKeyword][] = [
  ...cssWideKeywords.map((keyword): [string, CssWideKeyword] => [keyword, keyword]),
  ["-moz-initial", "initial"],
  [" Inherit ", "inherit"],
  ["REVERT-LAYER", "revert-layer"],
];

const scaleKeys = [
  ...new Set(Object.values(stylePropTable).flatMap((row) => ("scale" in row ? [row.scale] : []))),
].flatMap((scale) =>
  Object.keys(tokens)
    .filter((token) => token.startsWith(`--osechi-${scale}-`))
    .map((token) => token.slice(`--osechi-${scale}-`.length)),
);

const valueThatEndsADeclaration = fc
  .tuple(
    fc.constantFrom("", "1px", "red"),
    fc.constantFrom(";", "{", "}"),
    fc.constantFrom("", " color: blue", "--injected: 1", ".x{color:blue"),
  )
  .map((parts) => parts.join(""));

const drawnValue: fc.Arbitrary<Drawn> = fc.oneof(
  {
    arbitrary: fc
      .oneof(fc.constantFrom(...passedThrough, ...scaleKeys), fc.integer({ min: 0, max: 96 }))
      .map((value): Drawn => ({ value, kept: "value" })),
    weight: 3,
  },
  {
    arbitrary: fc
      .constantFrom(...writtenKeywords)
      .map(([value, keyword]): Drawn => ({ value, kept: keyword })),
    weight: 1,
  },
  { arbitrary: fc.constant<Drawn>({ value: null, kept: undefined }), weight: 1 },
  {
    arbitrary: valueThatEndsADeclaration.map((value): Drawn => ({ value, kept: undefined })),
    weight: 1,
  },
  {
    arbitrary: fc
      .constantFrom("", " ", "\t", "\n")
      .map((value): Drawn => ({ value, kept: undefined })),
    weight: 1,
  },
);

export const declaredStyleProp: fc.Arbitrary<DeclaredStyleProp> = fc.oneof(
  drawnValue.map(({ value, kept }) => ({
    written: value,
    kept: kept === undefined ? {} : { [baseKey]: kept },
  })),
  fc
    .record(Object.fromEntries(responsiveKeys.map((key) => [key, drawnValue])), {
      requiredKeys: [],
    })
    .map((byKey) => {
      const entries = Object.entries(byKey).flatMap(([key, drawn]): [string, Drawn][] =>
        drawn === undefined ? [] : [[key, drawn]],
      );
      return {
        written: Object.fromEntries(entries.map(([key, { value }]) => [key, value])),
        kept: Object.fromEntries(
          entries.flatMap(([key, { kept }]) => (kept === undefined ? [] : [[key, kept]])),
        ),
      };
    }),
);

export const stylePropCases: fc.Arbitrary<StylePropCase> = fc
  .record({
    styleProps: fc
      .uniqueArray(fc.constantFrom(...stylePropNames), { maxLength: 8 })
      .chain((names) =>
        fc.tuple(
          ...names.map((name) =>
            declaredStyleProp.map((declared): [StylePropName, DeclaredStyleProp] => [
              name,
              declared,
            ]),
          ),
        ),
      ),
    visibility: fc.record(
      {
        hiddenFrom: fc.option(fc.constantFrom(...breakpoints), { nil: null }),
        visibleFrom: fc.option(fc.constantFrom(...breakpoints), { nil: null }),
        lightHidden: fc.option(fc.boolean(), { nil: null }),
        darkHidden: fc.option(fc.boolean(), { nil: null }),
      },
      { requiredKeys: [] },
    ),
    classTokens,
    consumerStyle: consumerStyles,
    unstyled: fc.boolean(),
  })
  .chain((generated) =>
    fc
      .record({
        overrides: fc.subarray(
          generated.styleProps.map(([name]): Declaration => [
            customPropertyOf(name),
            consumerOverride,
          ]),
        ),
        stylesRoot: fc
          .tuple(
            consumerDeclarations(true),
            fc
              .subarray(generated.styleProps.map(([name]) => customPropertyOf(name)))
              .chain((properties) =>
                fc.tuple(
                  ...properties.map((property) =>
                    fc
                      .constantFrom(stylesOverride, undefined, null)
                      .map((written): DrawnDeclaration => [property, written]),
                  ),
                ),
              ),
          )
          .map(([declarations, overrides]) => [...declarations, ...overrides]),
      })
      .map(({ overrides, stylesRoot }) => ({
        ...generated,
        consumerStyle: generated.consumerStyle && {
          ...generated.consumerStyle,
          declarations: [...generated.consumerStyle.declarations, ...overrides],
        },
        stylesRoot,
      })),
  );

export const elementsToRender = fc.option(
  fc.constantFrom("div", "section", "article", "span", "a"),
  { nil: undefined },
);
