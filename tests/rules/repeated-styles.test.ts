import { parse } from "node:path";
import { expect, test } from "vite-plus/test";
import { withSharedLook } from "#/packages/core/src/shared-look.ts";
import { descendants, parseText, staticPropertyName, ts } from "#/scripts/syntax.ts";
import { librarySourceFiles, typedSource } from "#/tests/support/library-sources.ts";

type PartStyle = { readonly part: string; readonly declarations: ReadonlySet<string> };

const fewestRepeated = 9;
const shareRepeated = 0.8;

const repeatedUntilShared: readonly (readonly string[])[] = [
  ["ButtonGroupSection.root", "IconButtonGroupSection.root"],
  ["Checkbox.input", "Radio.radio"],
  ["Checkbox.label", "Radio.label", "Switch.label"],
  ["Checkbox.labelWrapper", "Radio.labelWrapper"],
  ["Checkbox.root", "Radio.root"],
  ["CheckboxCard.root", "RadioCard.root"],
];

const wordsOf = (name: string) => name.replaceAll(/(?<=[a-z])(?=[A-Z])/g, "-").toLowerCase();

function partStylesOf(name: string, source: ts.SourceFile): PartStyle[] {
  const ownVariable = new RegExp(`--(?:${wordsOf(name)}|${name.toLowerCase()})-`, "g");
  const written = (node: ts.Node) =>
    node
      .getText()
      .replaceAll(/\s+/g, "")
      .replaceAll(/,(?=[}\]])/g, "")
      .replaceAll(ownVariable, "--own-");
  return descendants(source)
    .filter((node): node is ts.CallExpression => ts.isCallExpression(node))
    .filter((call) => call.expression.getText() === "stylex.create")
    .flatMap(({ arguments: [styles] }) =>
      styles !== undefined && ts.isObjectLiteralExpression(styles) ? [...styles.properties] : [],
    )
    .flatMap((part) =>
      ts.isPropertyAssignment(part) && ts.isObjectLiteralExpression(part.initializer)
        ? [
            {
              part: `${name}.${staticPropertyName(part)}`,
              declarations: new Set(part.initializer.properties.map(written)),
            },
          ]
        : [],
    );
}

function repeats(one: PartStyle, other: PartStyle): boolean {
  const repeated = one.declarations.intersection(other.declarations).size;
  return (
    repeated >= fewestRepeated &&
    repeated >= shareRepeated * Math.min(one.declarations.size, other.declarations.size)
  );
}

function repeatedPairs(styles: readonly PartStyle[]): (readonly [PartStyle, PartStyle])[] {
  return styles.flatMap((one, index) =>
    styles
      .slice(index + 1)
      .filter((other) => repeats(one, other))
      .map((other) => [one, other] as const),
  );
}

const holds = (waiting: readonly string[], pair: readonly PartStyle[]) =>
  pair.every(({ part }) => waiting.includes(part));

test("two files do not write the same look twice, but for those that still wait to share one", () => {
  const pairs = repeatedPairs(
    librarySourceFiles.flatMap((file) => partStylesOf(parse(file).name, typedSource(file))),
  );

  expect(
    pairs
      .filter((pair) => !repeatedUntilShared.some((waiting) => holds(waiting, pair)))
      .map((pair) => pair.map(({ part }) => part).join(" and ")),
    `these parts repeat at least ${shareRepeated * 100}% of the smaller one's declarations. Write them once in a <name>-look.ts and join them with ${withSharedLook.name}, as packages/core/src/RadioIndicator.tsx does`,
  ).toEqual([]);
  expect(
    repeatedUntilShared.flatMap((waiting) => {
      const repeating = pairs.filter((pair) => holds(waiting, pair)).flat();
      return waiting.filter((name) => !repeating.some(({ part }) => part === name));
    }),
    "these parts no longer repeat each other, so take them out of repeatedUntilShared",
  ).toEqual([]);
});

const nine = "alignItems, color, display, height, inset, margin, opacity, position, width"
  .split(", ")
  .map((property) => `${property}: "var(--NAME-${property})"`);
const threeOfItsOwn = ["flexGrow", "flexShrink", "order"].map((property) => `${property}: "NAME"`);

test.for([
  ["nine declarations, each on its component's own variable", nine, nine, 1],
  ["eight", nine, nine.slice(1), 0],
  ["nine of twelve", [...nine, ...threeOfItsOwn], [...nine, ...threeOfItsOwn], 0],
] as const)(
  "%s repeated in two components are judged as the check says",
  ([, one, other, pairs]) => {
    const partsOf = (name: string, declarations: readonly string[]) =>
      partStylesOf(
        name,
        parseText(
          `const styles = stylex.create({ root: { ${declarations.join(", ").replaceAll("NAME", wordsOf(name))} } });`,
          ".tsx",
        ),
      );

    expect(repeatedPairs([...partsOf("OneBox", one), ...partsOf("OtherBox", other)])).toHaveLength(
      pairs,
    );
  },
);
