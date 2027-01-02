import { readFileSync } from "node:fs";
import { join, matchesGlob } from "node:path";
import type { JSX } from "@solidjs/web";
import * as fc from "fast-check";
import postcss from "postcss";
import { expect, expectTypeOf, test } from "vite-plus/test";
import { LIBRARY_CLASS_PREFIX } from "#/build-pipeline.ts";
import type { collapseVariables } from "#/src/Collapse.variables.ts";
import type { MovingPanel } from "#/src/panel-motion.ts";
import type * as Library from "#/src/index.ts";
import type { ElementProps, OwnOnly, PartsOptions, PolymorphicProps } from "#/src/parts.ts";
import {
  baseKey,
  canonicalOf,
  keywordClass,
  keywordsWithAClass,
  takesAClass,
  libraryStyleMark,
  canonicalStylePropNames,
  type DisplayPropName,
  type ResponsiveKey,
  responsiveKeys,
  stylePropClass,
  stylePropNames,
  stylePropTable,
  variableClass,
  visibilityClasses,
} from "#/src/style-prop-table.ts";
import {
  classTokens,
  consumerToken,
  declarationsByPart,
  consumerStyles,
  elementsToRender,
  inAnyCase,
  ownAttributeKeys,
  type PartAttributeCase,
  partAttributeCases,
  unwrittenAttributeValues,
  partClassTokens,
  declaredStyleProp,
  stringAttributes,
  stylePropCases,
} from "#/tests/arbitraries.ts";
import {
  builtComponents,
  carriedComponents,
  compiledClassesOf,
  isBuiltComponent,
  library,
  renderBuilt,
  renderBuiltWithin,
  builtPanelMotionClass,
  builtResolveVariables,
  builtRootPart,
  builtStableClass,
  themeModule,
  libraryOutputs,
  defaultColorClasses,
  variableNames,
  variableRows,
} from "#/tests/built-library.ts";
import {
  classesPropsFrom,
  classProp,
  classValueFrom,
  declaredBy,
  elsewhere,
  type PartClassToken,
  presentDeclarations,
  type StylePropCase,
  stylePropPropsOf,
  styleWritten,
} from "#/tests/consumer-props.ts";
import {
  propsThatShow,
  readsInOneRender,
  render,
  renderCarrier,
  renderTwiceOnOnePage,
  renderUnderTheme,
} from "#/tests/fixture-markup.ts";
import { colorClass } from "#/src/color-table.ts";
import {
  browserOnlyComponents,
  components,
  fixtures,
  polymorphicComponents,
  type TakesDisplay,
} from "#/tests/fixtures.ts";
import {
  classesOf,
  declarationsIn,
  depthsOf,
  type Element,
  elementsOf,
  elementCarrying,
  memberMarkupOf,
  rootElementOf,
  rulesOf,
  topLevelMarkup,
  topLevelTags,
  valuesInAnyCase,
  valuesOf,
  withoutLeadingRules,
} from "#/tests/markup.ts";
import { rulesThatStyleThePage } from "#/tests/page-rules.ts";
import { inRem } from "#/tests/in-rem.ts";
import { assertProperty } from "../../../tests/support/properties.ts";
import {
  contractFileOf,
  mostComponentsInAContractFile,
  playedFile,
} from "#/tests/contract-share.ts";
import { isReached } from "../../../tests/support/reached-components.ts";

const generatedRuns = 300;
const drawsOfAHalf = generatedRuns / 2;
const halves = [
  { half: "first", draws: { numRuns: drawsOfAHalf, path: "0" } },
  { half: "second", draws: { numRuns: drawsOfAHalf, path: `${drawsOfAHalf}` } },
];
const isOfThisFile = (name: string) => contractFileOf(name) === playedFile();
const isPlayedHere = (name: string) => isReached(name) && isOfThisFile(name);
const playedComponents = components.filter(([name]) => isPlayedHere(name));
const playedBuiltComponents = builtComponents.filter(isPlayedHere);
const playedPolymorphicComponents = polymorphicComponents.filter(isPlayedHere);
const containerPart = "container";
const repositoryRoot = join(import.meta.dirname, "../../..");
const contractSkill = ".agents/skills/verify-component-contract/SKILL.md";
const styleOverride = new RegExp(`^--${LIBRARY_CLASS_PREFIX}-`);
const registeredCustomProperties = new Set(
  libraryOutputs.flatMap(({ stylesheet }) =>
    [...stylesheet.matchAll(/@property\s+(--[\w-]+)/g)].map(([, property]) => property),
  ),
);
const everyMotionClass = new Set(
  builtComponents.flatMap((name) => motionClassesOf(name, builtRootPart)),
);
const servedComponents = playedComponents.filter(([name]) => !browserOnlyComponents.includes(name));
const servedNames = playedBuiltComponents.filter((name) => !browserOnlyComponents.includes(name));
const servedHalves = servedNames.flatMap((name) => halves.map((each) => ({ name, ...each })));
const compiled: Record<string, Record<string, string[]>> = Object.fromEntries(
  builtComponents.map((name) => [name, compiledClassesOf(name)]),
);

type TestStyles = { root: object };

const stylePropKeywordClasses = new Set(
  canonicalStylePropNames.flatMap((name) =>
    responsiveKeys.flatMap((key) =>
      keywordsWithAClass(stylePropTable[name].property).map((keyword) =>
        keywordClass(stylePropClass(name, key), keyword),
      ),
    ),
  ),
);
const variableKeywordClasses = new Set(
  variableRows.flatMap(({ name, row: { property } }) =>
    property === undefined
      ? []
      : responsiveKeys.flatMap((key) =>
          keywordsWithAClass(property).map((keyword) =>
            keywordClass(variableClass(name, key), keyword),
          ),
        ),
  ),
);
const stylePropClasses = new Set([
  ...canonicalStylePropNames.flatMap((name) =>
    responsiveKeys.map((key) => stylePropClass(name, key)),
  ),
  ...stylePropKeywordClasses,
  ...visibilityClasses,
]);

function rootOf(name: string, html: string): Element {
  return elementCarrying(html, builtStableClass(name, builtRootPart));
}

function fixtureOf(name: string) {
  return fixtures[name as keyof typeof fixtures];
}

function hasItsRootInAContainer(name: string): boolean {
  return containerPart in compiled[name] && fixtureOf(name)?.containerInsideRoot !== true;
}

function structuralRootOf(name: string, html: string): Element {
  const outer = withoutLeadingRules(html);
  if (!hasItsRootInAContainer(name)) return rootElementOf(outer);
  return rootElementOf(outer.slice(outer.indexOf(">") + 1, outer.lastIndexOf("</")));
}

function expectTheRootPartOnTheRoot(name: string, html: string): void {
  expect(
    elementsOf(html).filter((element) => partsOn(name, element).includes(builtRootPart)),
    `the root part of ${name} is on one element, its root: the first element of its markup, or the one inside its container part`,
  ).toEqual([structuralRootOf(name, html)]);
}

function partsOf(name: string): string[] {
  const late = fixtureOf(name)?.partsMissingFromServerMarkup ?? [];
  return Object.keys(compiled[name]).filter((part) => !late.includes(part));
}

const partClasses = Object.fromEntries(
  builtComponents.map((name) => [
    name,
    partsOf(name).map((part) => ({ part, stableClass: builtStableClass(name, part) })),
  ]),
);

function partsOn(name: string, element: Element): string[] {
  const classes = classesOf(element);
  return partClasses[name]
    .filter(({ stableClass }) => classes.includes(stableClass))
    .map(({ part }) => part);
}

function wrappedBy(name: string): string | undefined {
  return fixtures[name as keyof typeof fixtures]?.wraps;
}

type Drawer = { readonly component: string; readonly part: string };

function drawerOf(name: string, part: string): Drawer | undefined {
  const drawnBy: Readonly<Record<string, string | Drawer>> =
    fixtures[name as keyof typeof fixtures]?.drawnBy ?? {};
  const drawer = drawnBy[part];
  return typeof drawer === "string" ? { component: drawer, part: builtRootPart } : drawer;
}

function keptStyleOf(name: string, part = builtRootPart): [string, string][] {
  if (part !== builtRootPart) {
    return Object.entries(fixtureOf(name)?.keptPartStyles?.[part] ?? {});
  }
  return Object.entries(fixtures[name as keyof typeof fixtures]?.keptStyle ?? {});
}

function keptStylesOfTheComponentsOn(name: string, element: Element): [string, string][] {
  const ofTheTag = fixtureOf(name)?.keptStylesOutsideParts?.[element.tag];
  if (ofTheTag !== undefined) return Object.entries(ofTheTag);
  const classes = classesOf(element);
  return Object.entries(compiled).flatMap(([each, parts]) =>
    Object.keys(parts)
      .filter((part) => classes.includes(builtStableClass(each, part)))
      .flatMap((part) => keptStyleOf(each, part)),
  );
}

function behaviourWrites(name: string, element: Element, unstyled: boolean): readonly string[] {
  const fixture = fixtures[name as keyof typeof fixtures];
  const written: Readonly<Record<string, readonly string[]>> = fixture?.behaviourWrites ?? {};
  const alsoWritten: Readonly<Record<string, readonly string[]>> =
    (unstyled ? fixture?.behaviourWritesUnstyled : undefined) ?? {};
  const wrapped = wrappedBy(name);
  const drawers = Object.keys(fixture?.drawnBy ?? {}).flatMap(
    (part) => drawerOf(name, part)?.component ?? [],
  );
  return [
    ...partsOn(name, element).flatMap((part) => [
      ...(written[part] ?? []),
      ...(alsoWritten[part] ?? []),
    ]),
    ...[...(wrapped === undefined ? [] : [wrapped]), ...drawers].flatMap((component) =>
      behaviourWrites(component, element, unstyled),
    ),
  ];
}

function keepsMotionUnstyled(name: string): name is MovingPanel {
  return fixtures[name as keyof typeof fixtures]?.keepsMotionUnstyled === true;
}

function motionClassesOf(name: string, part: string): string[] {
  return part === builtRootPart && keepsMotionUnstyled(name)
    ? builtPanelMotionClass(name).split(" ")
    : [];
}

function isDrawnByItsOwner(name: string, part: string): boolean {
  return controlOwnerOf(name) !== name && part === controlPartOf(name);
}

function hasPart(name: string, part: string): boolean {
  const wrapped = wrappedBy(name);
  return (
    part in compiled[name] ||
    isDrawnByItsOwner(name, part) ||
    (wrapped !== undefined && hasPart(wrapped, part))
  );
}

function libraryClassesOf(name: string, part: string): string[] {
  const wrapped = wrappedBy(name);
  return [
    ...(isDrawnByItsOwner(name, part) ? libraryClassesOf(controlOwnerOf(name), part) : []),
    ...(wrapped !== undefined && hasPart(wrapped, part) ? libraryClassesOf(wrapped, part) : []),
    ...motionClassesOf(name, part),
    ...(compiled[name][part] ?? []),
    builtStableClass(name, part),
  ];
}

function writesItsVariable(component: string, className: string): boolean {
  const wrapped = wrappedBy(component);
  return (
    variableRows.some(
      ({ of, name }) => of.component === component && variableClass(name, baseKey) === className,
    ) ||
    (wrapped !== undefined && writesItsVariable(wrapped, className))
  );
}

function paintsItsColour(component: string, className: string): boolean {
  if (fixtureOf(component)?.paintsAColor !== true) return false;
  return className === colorClass || className.startsWith(`${colorClass}-`);
}

function writtenByItsCarrier(component: string, className: string): boolean {
  const carrier = fixtureOf(component)?.carrier;
  const carried: unknown =
    carrier === undefined ? undefined : Reflect.get(Object(library[carrier]), "classes");
  return Object.values(Object(carried)).includes(className);
}

function expectCompiledClassesFirst(name: string, part: string, element: Element): void {
  const drawer = drawerOf(name, part);
  const ofTheDrawer = drawer === undefined ? [] : libraryClassesOf(drawer.component, drawer.part);
  const library = [...ofTheDrawer, ...libraryClassesOf(name, part)];
  const wrapped = wrappedBy(name);
  const classes = classesOf(element).filter(
    (found) =>
      (drawer === undefined ||
        !(
          writesItsVariable(drawer.component, found) ||
          stylePropClasses.has(found) ||
          paintsItsColour(drawer.component, found)
        )) &&
      (wrapped === undefined ||
        !(
          writesItsVariable(wrapped, found) ||
          writtenByItsCarrier(wrapped, found) ||
          paintsItsColour(wrapped, found)
        )),
  );
  expect(
    classes.slice(0, library.length),
    `the ${part} part of ${name} starts with exactly the classes of its compiled styles, then its stable class, after those of the component it wraps or that draws it`,
  ).toEqual(library);
}

test("the markup of a member keeps a stray element around it, and leaves out the list item its carrier draws", () => {
  const member = '<li class="osechi-ListItem-root">One</li>';
  const within = (wrapped: string) =>
    memberMarkupOf(
      `<ul class="osechi-List-root">${wrapped}</ul>`,
      "osechi-List-",
      "osechi-ListItem-",
    );

  expect(within(`<div>${member}</div>`)).toBe(`<div>${member}</div>`);
  expect(within(`<div role="listitem">${member}</div>`)).toBe(member);
});

test(
  "every component the library exports is held to the root contract",
  { tags: ["rule:check-covers-component-reads"] },
  () => {
    const exportedComponents = Object.entries(library)
      .filter(([, exported]) => isBuiltComponent(exported))
      .map(([name]) => name);

    expect(exportedComponents.sort()).toEqual(Object.keys(fixtures).sort());
    expect(builtComponents).toEqual(Object.keys(fixtures).sort());
  },
);

function controlPartOf(name: string): string {
  return fixtures[name as keyof typeof fixtures]?.controlPart ?? builtRootPart;
}

function controlOwnerOf(name: string): string {
  return fixtures[name as keyof typeof fixtures]?.controlOwner ?? name;
}

function hasItsOwnRootStyles(name: string): boolean {
  const fixture = fixtures[name as keyof typeof fixtures];
  return fixture?.controlPart !== undefined || fixture?.keptStyle !== undefined;
}

function controlOf(name: string, html: string): Element {
  return elementCarrying(html, builtStableClass(name, controlPartOf(name)));
}

test.each(browserOnlyComponents.filter(isPlayedHere))(
  "%s, whose fixture says it renders in the browser alone, renders nothing on the server",
  (name) => {
    expect(render(name)).toBe("");
  },
);

test.for(servedComponents)(
  "%s starts its root with exactly the classes of its compiled root styles and then its own stable root class, its only one but for that of a component it wraps, and puts every class and attribute a consumer passes on it, but the id of an Input.Wrapper, which its root leaves out, the aria-label of a Progress, which names its section, the names and the description of an Editable, which its field takes, and one the component takes as an element, such as the title of an Alert",
  async ([name, component], context) => {
    const rootClasses = builtComponents.map((other) => builtStableClass(other, builtRootPart));
    await assertProperty(
      context,
      fc.property(classTokens, stringAttributes, fc.boolean(), (tokens, attributes, flag) => {
        const html = render(name, {
          ...component.drawsLeastWith,
          class: classValueFrom(tokens),
          ...attributes,
          [component.booleanAttribute]: flag,
        });
        const root = rootOf(name, html);
        const control = controlOf(name, html);
        const classes = classesOf(root);

        expect(root.tag).toBe(component.tag);
        expect(valuesOf(root, "class")).toHaveLength(1);
        expect(
          classes.filter((found) => rootClasses.includes(found)),
          "the root carries one stable root class, its own, after that of the component it wraps",
        ).toEqual(
          libraryClassesOf(name, builtRootPart).filter((found) => rootClasses.includes(found)),
        );
        expectCompiledClassesFirst(name, builtRootPart, root);
        for (const { token, applied } of tokens) {
          expect(classes.includes(token), `class "${token}"`).toBe(applied);
        }
        for (const [attribute, value] of Object.entries(attributes)) {
          const isLeftOut =
            (attribute === "id" && component.rootTakesNoId) ||
            component.namesAPart?.includes(attribute) ||
            attribute in component.elementProps;
          const written = isLeftOut ? [] : [value];
          expect(valuesOf(control, attribute.toLowerCase()), attribute).toEqual(written);
          expect(valuesInAnyCase(control, attribute), `${attribute} in no other case`).toEqual(
            written,
          );
        }
        expect(valuesOf(control, component.booleanAttribute)).toEqual(flag ? [true] : []);
      }),
      {
        numRuns: generatedRuns,
        examples: ["aria-labelledby", ...(component.namesAPart ?? [])].map(
          (name): [[], Readonly<Record<string, string>>, boolean] => [[], { [name]: "a" }, false],
        ),
      },
    );
  },
);

test.for(servedComponents)(
  "%s, under a theme whose components entry is keyed by its export name, takes the entry's defaultProps for the props it is not given and puts the entry's root class and styles on its root, each under the consumer's",
  async ([name, { drawsLeastWith }], context) => {
    await assertProperty(
      context,
      fc.property(
        fc.uniqueArray(consumerToken, { minLength: 4, maxLength: 4 }),
        fc.constantFrom("red", "green"),
        ([themed, given, filled, kept], color) => {
          const theme = {
            components: {
              [name]: {
                defaultProps: { "data-filled": filled, "data-kept": themed },
                classes: { root: themed },
                styles: { root: { color, "--themed": filled } },
              },
            },
          };
          const html = renderUnderTheme(name, theme, {
            ...drawsLeastWith,
            class: given,
            "data-kept": kept,
            style: { color: "blue" },
          });
          const root = rootOf(name, html);
          const control = controlOf(name, html);
          const classes = classesOf(root);
          const style = Object.fromEntries(declarationsIn(valuesOf(root, "style")[0]));

          expect(valuesOf(control, "data-filled"), "the theme's default").toEqual([filled]);
          expect(valuesOf(control, "data-kept"), "the consumer's prop").toEqual([kept]);
          expect(classes.indexOf(themed), "the theme's class").toBeGreaterThan(-1);
          expect(classes.indexOf(themed), "before the consumer's").toBeLessThan(
            classes.indexOf(given),
          );
          expect(style).toMatchObject({ color: "blue", "--themed": filled });
        },
      ),
      { numRuns: generatedRuns },
    );
  },
);

test.each(servedNames)(
  "%s renders, under its fixture, the root on one element and every other key of its built styles object on at least one element, each starting with exactly that key's compiled classes and then its stable class, the root first or the first part inside the container part",
  (name) => {
    const parts = partsOf(name);
    const html = render(name);
    const elements = elementsOf(html);
    const rendered = elements.flatMap((element) => partsOn(name, element));

    const partsInOrder = elements.flatMap((element) => partsOn(name, element));
    expect(
      partsInOrder.slice(0, partsInOrder[0] === containerPart ? 2 : 1),
      "the first part is the root, or the container part, with the root the next part",
    ).toEqual(partsInOrder[0] === containerPart ? [containerPart, builtRootPart] : [builtRootPart]);
    expect(
      elements.filter((element) => partsOn(name, element).length > 1),
      "an element carries one part",
    ).toEqual([]);
    expect(
      rendered.filter((part) => part === builtRootPart),
      `the root part of ${name} is on one element of the markup its fixture renders`,
    ).toEqual([builtRootPart]);
    expect(
      [...new Set(rendered)].sort(),
      `each key of the built styles object of ${name} is on at least one element of the markup its fixture renders`,
    ).toEqual([...parts].sort());
    for (const element of elements) {
      for (const part of partsOn(name, element)) expectCompiledClassesFirst(name, part, element);
    }
  },
);

test(
  "a component that another export carries as a static member is exported under the carrier's name followed by the member's, and rendered outside its carrier it throws an error that names the carrier",
  { tags: ["rule:component-rendered-app-source"] },
  () => {
    const carried = Object.entries(carriedComponents);

    expect(carried).not.toEqual([]);
    const dotted = (component: string) => {
      const carriedBy = carriedComponents[component];
      return carriedBy === undefined ? component : `${carriedBy.carrier}.${carriedBy.member}`;
    };
    for (const [name, { carrier, member }] of carried) {
      expect(name).toBe(`${carrier}${member}`);
      const fixture = fixtures[name as keyof typeof fixtures];
      if (fixture?.standalone) continue;
      const named = dotted(fixture?.carrier ?? carrier);
      expect(() => renderBuilt(name, {}), name).toThrow(
        new RegExp(`^\\S+ must be rendered inside ${named.replace(".", "\\.")}\\.$`),
      );
    }
  },
);

test.each(servedComponents)(
  "%s reads each prop of its type that takes an element once for each part that shows it in a server render of its fixture, so an element a consumer passes is created once for each",
  (
    name,
    {
      elementProps,
      elementPropsMissingFromServerMarkup: late = [],
      hiddenBy,
      props,
      partsShowingEachProp = 1,
    },
  ) => {
    const rendered = Object.keys(elementProps);
    const missing: readonly string[] = late;
    const hides = new Map(Object.entries(hiddenBy ?? {}));

    expect(Object.keys(props), "the fixture gives each such prop").toEqual(
      expect.arrayContaining(rendered),
    );
    for (const prop of rendered) {
      const hiding = hides.get(prop);
      const shown = hiding === undefined ? {} : { [String(hiding)]: undefined };
      expect(readsInOneRender(name, prop, shown), prop).toBe(
        missing.includes(prop) ? 0 : partsShowingEachProp,
      );
    }
  },
);

const valuesThePlatformRendersNothingFor = [null, undefined, false, true, "", []];

function expectNothingFrom(
  kind: true | "flag" | "state" | "removable" | "membersOnly",
  prop: string,
  renderedWith: (value: unknown) => string,
): void {
  const without = renderedWith(undefined);
  const removed = renderedWith(null);
  if (kind === "removable") {
    expect(removed, `${prop}={null} removes the default`).not.toBe(without);
  }
  const setsAState = kind === "flag" || kind === "state";
  for (const nothing of valuesThePlatformRendersNothingFor) {
    if (nothing === undefined || (nothing === true && setsAState)) continue;
    expect(renderedWith(nothing), `${prop}={${JSON.stringify(nothing)}}`).toBe(
      kind === "removable" ? removed : without,
    );
  }
}

function expectOneElementOnly(
  prop: string,
  refusal: string,
  renderedWith: (value: unknown) => string,
): void {
  for (const other of [0, "plain words", ...valuesThePlatformRendersNothingFor]) {
    expect(() => renderedWith(other), `${prop}={${JSON.stringify(other)}}`).toThrow(refusal);
  }
}

test.each(servedComponents)(
  "%s renders a 0 given to a prop of its type that takes an element, or, for a prop that only sets a state, what true gives, or nothing for a prop that takes only its members, and renders for null, undefined, false, true, an empty string and an empty list what it renders without the prop, but for true given to a prop that sets a state, and nothing at all in place of the default of a prop that null removes, and refuses each of them for a prop that takes one element",
  { tags: ["rule:exported-component-reads-prop"] },
  (
    name,
    {
      drawnInTheCarrier = [],
      elementProps,
      elementPropsMissingFromServerMarkup: late = [],
      hiddenBy,
      props,
      refusesAs,
    },
  ) => {
    const rendered = Object.keys(elementProps);
    const missing: readonly string[] = late;
    const hides = new Map(Object.entries(hiddenBy ?? {}));
    const inTheCarrier: readonly string[] = drawnInTheCarrier;
    for (const [prop, kind] of Object.entries(elementProps)) {
      if (kind === "sole") {
        expectOneElementOnly(prop, `${refusesAs} takes one element`, (value) =>
          render(name, { [prop]: value }),
        );
        continue;
      }
      const hiding = hides.get(prop);
      const shown = {
        ...(hiding === undefined ? {} : { [String(hiding)]: undefined }),
        ...propsThatShow(name, prop),
      };
      const drawn = inTheCarrier.includes(prop) ? renderCarrier : render;
      const without = drawn(name, { ...shown, [prop]: undefined });

      const zero = drawn(name, { ...shown, [prop]: 0 });
      if (kind === "state") {
        expect(zero, `${prop}={0} sets the state`).not.toBe(without);
        const set = render(name, { ...shown, [prop]: true });
        expect(zero, `${prop}={0} as true`).toBe(set);
        expect(render(name, { ...shown, [prop]: "Text" }), `${prop}="Text" as true`).toBe(set);
      } else if (missing.includes(prop)) {
        expect(zero, `${prop}={0}, which only the browser shows`).toBe(without);
      } else if (kind === "membersOnly") {
        expect(zero, `${prop}={0} is no member`).toBe(without);
      } else {
        expect(zero, `${prop}={0}`).toContain(">0<");
      }
      expectNothingFrom(kind, prop, (value) => drawn(name, { ...shown, [prop]: value }));
    }
    expect(Object.keys(props)).toEqual(expect.arrayContaining(rendered));
  },
);

function expectClassesOnTheirParts(name: string, html: string, tokens: PartClassToken[]): void {
  expectTheRootPartOnTheRoot(name, html);
  const given = tokens.map(({ token }) => token);
  for (const element of elementsOf(html)) {
    const [part] = partsOn(name, element);
    const where = part === undefined ? `<${element.tag}>, which is no part` : `the ${part} part`;
    const ownTokens = tokens.filter(({ target }) => target === part).map(({ token }) => token);
    const classTokensOnRoot = tokens
      .filter(({ target }) => part === builtRootPart && target === classProp)
      .map(({ token }) => token);
    const wanted = tokens.filter(
      ({ token, applied }) =>
        applied && (ownTokens.includes(token) || classTokensOnRoot.includes(token)),
    );
    const classes = classesOf(element);
    const rank = (found: string): number[] => {
      if (part !== undefined && compiled[name][part].includes(found)) return [0];
      if (part !== undefined && found === builtStableClass(name, part)) return [1];
      if (ownTokens.includes(found)) return [2];
      return classTokensOnRoot.includes(found) ? [3] : [];
    };
    const ranks = classes.flatMap(rank);

    expect(
      classes.filter((found) => given.includes(found)).sort(),
      `the consumer's classes on ${where}`,
    ).toEqual(wanted.map(({ token }) => token).sort());
    expect(
      ranks,
      `on ${where}, the library's classes come first, then the stable class, then classes.${part}, and on the root the class prop last`,
    ).toEqual([...ranks].sort((before, after) => before - after));
  }
}

test.for(servedHalves)(
  "$name puts a class that classes names for a part on exactly that part's element, after the library's classes and the stable class, and the class prop after classes.root, in the $half half of the draws",
  async ({ name, draws }, context) => {
    const parts = partsOf(name);
    await assertProperty(
      context,
      fc.property(partClassTokens(parts), (tokens) => {
        expectClassesOnTheirParts(name, render(name, classesPropsFrom(parts, tokens)), tokens);
      }),
      draws,
    );
  },
);

test.for(servedHalves)(
  "$name puts the declarations styles names for a part in exactly that part's style, beside the custom property of each of its own variables, leaves out an undefined or null one, and puts the consumer's style after styles.root, where an undefined or null one replaces nothing, in the $half half of the draws",
  { tags: ["rule:exported-component-puts-consumer"] },
  async ({ name, draws }, context) => {
    await assertProperty(
      context,
      fc.property(
        declarationsByPart(partsOf(name)),
        consumerStyles,
        fc.boolean(),
        (byPart, consumerStyle, unstyled) => {
          const html = render(name, {
            styles: Object.fromEntries(
              Object.entries(byPart).map(([part, declarations]) => [
                part,
                Object.fromEntries(declarations),
              ]),
            ),
            ...styleWritten(consumerStyle),
            unstyled,
          });

          expectTheRootPartOnTheRoot(name, html);
          for (const element of elementsOf(html)) {
            const [part] = partsOn(name, element);
            const wanted = [
              ...(part === undefined
                ? keptStylesOfTheComponentsOn(name, element)
                : keptStyleOf(name, part)),
              ...presentDeclarations((part === undefined ? undefined : byPart[part]) ?? []),
              ...(part === builtRootPart ? declaredBy(consumerStyle) : []),
            ];
            const ownVariables = classesOf(element)
              .filter((found) => found.startsWith(`${LIBRARY_CLASS_PREFIX}-`))
              .filter((found) => !stylePropClasses.has(found))
              .map((found) => `--${found}`);
            const named = wanted.map(([property]) => property);
            const ofTheBehaviour = behaviourWrites(name, element, unstyled).filter(
              (property) => !named.includes(property),
            );
            expect(valuesOf(element, "style").length).toBeLessThanOrEqual(1);
            expect(
              Object.fromEntries(
                declarationsIn(valuesOf(element, "style")[0]).filter(
                  ([property]) =>
                    !ownVariables.includes(property) && !ofTheBehaviour.includes(property),
                ),
              ),
              part === undefined
                ? `<${element.tag}>, which is no part, has no style but what the component it is a part of keeps`
                : `the ${part} part's style holds styles.${part} without its undefined and null values${part === builtRootPart ? ", and then the consumer's style without its undefined and null values, which wins" : ""}`,
            ).toEqual(Object.fromEntries(wanted));
          }
        },
      ),
      draws,
    );
  },
);

function compiledClassesFor(name: string, element: Element, every: string[]): string[] {
  const parts = partsOn(name, element);
  if (parts.length > 0) {
    return parts.flatMap((part) => {
      const drawer = drawerOf(name, part);
      return [
        ...compiled[name][part],
        ...(drawer === undefined ? [] : compiled[drawer.component][drawer.part]),
      ];
    });
  }
  const classes = classesOf(element);
  const ofAMember = builtComponents.some((other) => {
    const start = builtStableClass(other, "");
    return other !== name && classes.some((found) => found.startsWith(start));
  });
  return ofAMember ? [] : every;
}

test.for(servedHalves)(
  "$name with unstyled drops every class of its compiled styles from every part, a member it carries, but a Grid's column, keeping its own, and keeps every stable part class, every consumer class and, on the root of a component whose fixture says so, exactly the classes of its panel's motion, in the $half half of the draws",
  async ({ name, draws }, context) => {
    const parts = partsOf(name);
    const everyCompiledClass = Object.values(compiled[name]).flat();
    const marked = elementsOf(render(name)).flatMap((element) => partsOn(name, element));
    await assertProperty(
      context,
      fc.property(partClassTokens(parts), (tokens) => {
        const html = render(name, { ...classesPropsFrom(parts, tokens), unstyled: true });
        const elements = elementsOf(html);

        expect(
          elements.flatMap((element) => {
            const compiledClasses = compiledClassesFor(name, element, everyCompiledClass);
            return classesOf(element)
              .filter((found) => compiledClasses.includes(found))
              .map((found) => `${found} on <${element.tag}>`);
          }),
          "no class of the compiled styles",
        ).toEqual([]);
        expect(
          elements.flatMap((element) => partsOn(name, element)),
          "every stable part class, on the same elements in the same order",
        ).toEqual(marked);
        expect(
          classesOf(rootOf(name, html)).filter((found) => everyMotionClass.has(found)),
          "the classes of a panel's motion",
        ).toEqual(motionClassesOf(name, builtRootPart));
        expectClassesOnTheirParts(name, html, tokens);
      }),
      draws,
    );
  },
);

test("a Grid with unstyled drops every class of its column's compiled styles, and the column keeps its stable classes", () => {
  const compiledOfColumn = Object.values(compiled.GridCol).flat();
  const classesOfColumn = (unstyled: boolean) =>
    classesOf(
      elementsOf(
        renderBuiltWithin({ carrier: "Grid", props: { unstyled } }, "GridCol", {
          span: 6,
          children: "Content",
        }),
      )[0],
    );
  const stable = [builtStableClass("GridCol", builtRootPart), builtStableClass("Grid", "col")];

  expect(classesOfColumn(false)).toEqual(expect.arrayContaining([...compiledOfColumn, ...stable]));
  expect(classesOfColumn(true).filter((found) => compiledOfColumn.includes(found))).toEqual([]);
  expect(classesOfColumn(true)).toEqual(expect.arrayContaining(stable));
});

test.for(servedComponents)(
  "%s keeps an attribute whose name a module of the library might take for itself",
  ([name, { drawings = [] }]) => {
    const attributes = { content: "c", shape: "s", loader: "l", drawing: "d", root: "r" };
    for (const given of [{}, ...drawings]) {
      const control = controlOf(name, render(name, { ...given, ...attributes }));
      for (const [attribute, value] of Object.entries(attributes)) {
        expect(valuesOf(control, attribute), attribute).toEqual([value]);
      }
    }
  },
);

const stableClassPrefix = builtStableClass("", "").slice(0, -1);
const stylesheetClasses = new Set(
  libraryOutputs.flatMap(({ stylesheet }) =>
    [...stylesheet.matchAll(/\.([\w-]+)/g)].map(([, className]) => className),
  ),
);

function drawnElementsOf(html: string): Element[] {
  return elementsOf(html).filter(
    (element) => !classesOf(element).some((found) => found.startsWith(stableClassPrefix)),
  );
}

test.each(playedComponents)(
  "%s puts a class of the library on an element that is no part only where its fixture names a drawing, whose elements carry no style, no class a consumer gives and, with unstyled, no class",
  (name, { drawings = [] }) => {
    const drawnClasses = (html: string) => drawnElementsOf(html).flatMap(classesOf);
    const ofADrawing = drawings.flatMap((drawing) => drawnClasses(render(name, drawing)));
    expect(
      drawnClasses(render(name)).filter(
        (found) => stylesheetClasses.has(found) && !ofADrawing.includes(found),
      ),
      "the fixture's own props draw no class but a drawing's",
    ).toEqual([]);
    for (const drawing of drawings) {
      const given = { ...drawing, class: "given", classes: { root: "named" } };
      const styled = render(name, given);
      const drawn = drawnClasses(styled);

      expect(drawn, "the drawing carries the library's classes").not.toEqual([]);
      expect(
        drawn.filter((found) => !stylesheetClasses.has(found)),
        "and no other",
      ).toEqual([]);
      expect(drawnElementsOf(styled).flatMap((element) => valuesOf(element, "style"))).toEqual([]);
      expect(drawnClasses(render(name, { ...given, unstyled: true })), "unstyled").toEqual([]);
    }
  },
);

function expectStylePropsOnRoot(name: string, root: Element, generated: StylePropCase): void {
  const { styleProps, visibility, classTokens: tokensOfClass } = generated;
  const classes = classesOf(root);
  const styleText = String(valuesOf(root, "style")[0] ?? "");
  const declared = new Map(declarationsIn(valuesOf(root, "style")[0]));
  const consumerGave = declaredBy(generated.consumerStyle);
  const consumerNames = consumerGave.map(([property]) => property);
  const stylesRootGave = presentDeclarations(
    Object.entries(Object.fromEntries(generated.stylesRoot)),
  );
  const writtenByTheConsumer = [
    ...keptStyleOf(name).map(([property]) => property),
    ...consumerNames,
    ...stylesRootGave.map(([property]) => property),
    ...behaviourWrites(name, root, generated.unstyled),
  ];
  const keptPairs = new Map(
    styleProps
      .toSorted(([prop], [other]) => stylePropNames.indexOf(prop) - stylePropNames.indexOf(other))
      .flatMap(([prop, { kept }]) =>
        responsiveKeys.flatMap((key): [string, string | undefined][] => {
          const given = kept[key];
          if (given === undefined) return [];
          const className = stylePropClass(canonicalOf(prop), key);
          const { property } = stylePropTable[canonicalOf(prop)];
          const hasAClass = given !== "value" && takesAClass(property, given);
          return [[className, hasAClass ? keywordClass(className, given) : undefined]];
        }),
      ),
  );
  const keywordClasses = [...keptPairs.values()].filter((found) => found !== undefined);
  const visibilityGiven = Object.values(visibility).filter(
    (given) => given !== null && given !== undefined && given !== false,
  ).length;
  const libraryClasses = classes.filter(
    (found) => found.startsWith(`${LIBRARY_CLASS_PREFIX}-`) && !defaultColorClasses.has(found),
  );
  const styleClasses = libraryClasses.filter((found) => stylePropClasses.has(found));
  const readByAClass = styleClasses.filter((found) => declared.has(`--${found}`));
  const givenKeywords = styleClasses.filter((found) => stylePropKeywordClasses.has(found));

  expect(valuesOf(root, "class")).toHaveLength(1);
  expect(classes).toContain(builtStableClass(name, builtRootPart));
  for (const { token, applied } of tokensOfClass) {
    expect(classes.includes(token), `class "${token}"`).toBe(applied);
  }
  expect(valuesOf(root, "style").length).toBeLessThanOrEqual(1);
  expect(styleText, "no value that holds a brace reaches style").not.toMatch(/[{}]/);
  expect(
    readByAClass.length,
    "one class and one custom property for each kept value of a style prop at a breakpoint that is not a CSS-wide keyword or is initial on a property that is not inherited, and none for null, an empty or blank string or a value that holds ;, { or } outside a string or a URL that it closes",
  ).toBe(keptPairs.size - keywordClasses.length);
  expect(
    givenKeywords.toSorted(),
    "for each other CSS-wide keyword, -moz-initial as initial and in any case and spacing, the class of that keyword at its breakpoint and no custom property",
  ).toEqual(keywordClasses.toSorted());
  expect(givenKeywords.filter((found) => declared.has(`--${found}`))).toEqual([]);
  expect(
    styleClasses.length - readByAClass.length - givenKeywords.length,
    "one class and no custom property for each of hiddenFrom and visibleFrom given, and for each of lightHidden and darkHidden given true",
  ).toBe(visibilityGiven);
  expect(
    libraryClasses.filter(
      (found) =>
        !stylePropClasses.has(found) &&
        !variableKeywordClasses.has(found) &&
        !declared.has(`--${found}`),
    ),
    "each class of the component's own variables reads its custom property, but a CSS-wide keyword's",
  ).toEqual([]);
  expect(
    [...declared.keys()].filter(
      (property) =>
        !writtenByTheConsumer.includes(property) && !libraryClasses.includes(property.slice(2)),
    ),
    "a style prop writes only the custom property its own class reads",
  ).toEqual([]);
  expect(
    consumerGave.filter(([property, value]) => declared.get(property) !== value),
    "the consumer's style keeps every declaration it sets, a --sx- one included",
  ).toEqual([]);
  expect(
    stylesRootGave.filter(
      ([property, value]) => !consumerNames.includes(property) && declared.get(property) !== value,
    ),
    "styles.root keeps every declaration it sets that the consumer's style does not replace, a --sx- one included",
  ).toEqual([]);
}

test.for(servedComponents)(
  "%s gives every kept style-prop value it takes one class and the one custom property that class reads, drops null, an empty or blank string and every value that holds ;, { or } outside a string or a URL that it closes, keeps the consumer's class and style on top, renders the element component names, and renders the same markup twice",
  async ([name, { tag, polymorphic, drawsLeastWith }], context) => {
    await assertProperty(
      context,
      fc.property(
        stylePropCases,
        polymorphic ? elementsToRender : fc.constant(undefined),
        (generated, component) => {
          const props = {
            ...drawsLeastWith,
            ...stylePropPropsOf(generated),
            ...(component === undefined ? {} : { component }),
          };
          const html = render(name, props);
          const root = rootOf(name, html);

          expect(render(name, props), "a second render gives the same markup").toBe(html);
          const named = component ?? tag;
          expect((component === undefined ? root : controlOf(name, html)).tag).toBe(named);
          expectStylePropsOnRoot(name, root, generated);
        },
      ),
      { numRuns: generatedRuns },
    );
  },
);

type ButtonProps = Parameters<typeof Library.Button>[0];
type PartsOf<Props extends { classes?: unknown }> = keyof Exclude<
  NonNullable<Props["classes"]>,
  (...args: never[]) => unknown
>;

function RefusesDisplay(props: { label: string } & Partial<Record<DisplayPropName, never>>) {
  return <section>{props.label}</section>;
}

function TakesTone(props: { tone: "calm" | "loud" }) {
  return <section>{props.tone}</section>;
}

test("Button's classes take section, a key of its stylex.create block, and not leftSection, a prop", () => {
  expectTypeOf<"section">().toExtend<PartsOf<ButtonProps>>();
  expectTypeOf<"leftSection">().not.toExtend<PartsOf<ButtonProps>>();
});

test("PolymorphicProps takes the attributes of the element component names and the props of the component it names, refuses every style prop that component declares never, and refuses a prop neither declares, such as nonsense", () => {
  expectTypeOf<"href">().toExtend<keyof PolymorphicProps<"a", TestStyles>>();
  expectTypeOf<"href">().not.toExtend<keyof PolymorphicProps<"div", TestStyles>>();
  expectTypeOf<"tone">().toExtend<keyof PolymorphicProps<typeof TakesTone, TestStyles>>();
  expectTypeOf<"nonsense">().not.toExtend<keyof PolymorphicProps<typeof TakesTone, TestStyles>>();
  expectTypeOf<
    TakesDisplay<PolymorphicProps<typeof TakesTone, TestStyles>>
  >().toEqualTypeOf<true>();
  expectTypeOf<
    TakesDisplay<PolymorphicProps<typeof RefusesDisplay, TestStyles>>
  >().toEqualTypeOf<false>();
});

test("Input and InputBase refuse children on a native input alone, and take the attributes of the element component names, as Input.ClearButton does; TextInput takes no component", () => {
  type ChildrenOf<Props extends { children?: unknown }> = Exclude<Props["children"], undefined>;

  expectTypeOf<ChildrenOf<Library.InputProps>>().toEqualTypeOf<never>();
  expectTypeOf<ChildrenOf<Library.InputBaseProps>>().toEqualTypeOf<never>();
  expectTypeOf<ChildrenOf<Library.TextInputProps>>().toEqualTypeOf<never>();
  expectTypeOf<string>().toExtend<Library.InputProps<"button">["children"]>();
  expectTypeOf<string>().toExtend<Library.InputBaseProps<"select">["children"]>();
  expectTypeOf<"rows">().toExtend<keyof Library.InputProps<"textarea">>();
  expectTypeOf<"rows">().toExtend<keyof Library.InputBaseProps<"textarea">>();
  expectTypeOf<"rows">().not.toExtend<keyof Library.InputProps>();
  expectTypeOf<"tone">().toExtend<keyof Library.InputProps<typeof TakesTone>>();
  expectTypeOf<"href">().toExtend<keyof Library.InputClearButtonProps<"a">>();
  expectTypeOf<"href">().not.toExtend<keyof Library.InputClearButtonProps>();
  expectTypeOf<"component">().not.toExtend<keyof Library.TextInputProps>();
});

test.each(playedPolymorphicComponents)(
  "%s renders the element its component prop names, with that element's attributes",
  (name) => {
    const control = controlOf(name, render(name, { component: "a", href: elsewhere }));

    expect(control.tag).toBe("a");
    expect(valuesOf(control, "href")).toEqual([elsewhere]);
  },
);

test("renderRoot is a prop of a polymorphic component alone", () => {
  expectTypeOf<"renderRoot">().toExtend<keyof PolymorphicProps<"div", TestStyles>>();
  expectTypeOf<"renderRoot">().not.toExtend<keyof ElementProps<"div", TestStyles>>();
});

test.each(playedPolymorphicComponents)(
  "%s renders the element renderRoot returns, which carries that part's class and attributes, and its root carries the style",
  (name) => {
    const html = render(name, {
      component: "span",
      renderRoot: (given: JSX.HTMLAttributes<HTMLAnchorElement>) => (
        <a href={elsewhere} {...given} />
      ),
      "data-given": "given",
      style: { color: "red" },
    });
    const control = controlOf(name, html);

    expect(control.tag).toBe("a");
    expect(valuesOf(control, "href")).toEqual([elsewhere]);
    expect(valuesOf(control, "data-given")).toEqual(["given"]);
    expect(
      Object.fromEntries(declarationsIn(valuesOf(rootOf(name, html), "style")[0])),
    ).toMatchObject({
      color: "red",
    });
  },
);

test.each(playedPolymorphicComponents)(
  "%s gives renderRoot no classes, styles, unstyled or attributes prop when its component prop names a function component",
  (name) => {
    const part = controlPartOf(name);
    const control = controlOf(
      name,
      render(name, {
        component: Card,
        renderRoot: (given: JSX.HTMLAttributes<HTMLAnchorElement>) => <a {...given} />,
        classes: { [part]: "from-classes" },
        styles: { [part]: { color: "red" } },
        unstyled: true,
        attributes: { [part]: { "data-from": "attributes" } },
      }),
    );

    expect(control.tag).toBe("a");
    expect(
      control.attributes
        .map(([attribute]) => attribute)
        .filter((attribute) => ["classes", "styles", "unstyled", "attributes"].includes(attribute)),
    ).toEqual([]);
    expect(classesOf(control)).toContain("from-classes");
    expect(valuesOf(control, "data-from")).toEqual(["attributes"]);
  },
);

test("createParts takes in own an attribute of the root, and refuses a class, a style, a data attribute, which goes in mod, a ref or an event handler, which go in bind, and an attribute the root does not take, beside an attribute it takes too", () => {
  type Input = ElementProps<"input", TestStyles>;
  type Own<Given> = { own: Given } extends PartsOptions<"Test", Input> &
    OwnOnly<{ own: Given }, Input>
    ? true
    : false;

  expectTypeOf<Own<{ type: "text"; "aria-label": "Label" }>>().toEqualTypeOf<true>();
  expectTypeOf<Own<{ "data-inline": "true" }>>().toEqualTypeOf<false>();
  expectTypeOf<Own<{ type: "text"; "data-inline": "true" }>>().toEqualTypeOf<false>();
  expectTypeOf<Own<{ class: "given" }>>().toEqualTypeOf<false>();
  expectTypeOf<Own<{ type: "text"; class: "given" }>>().toEqualTypeOf<false>();
  expectTypeOf<Own<{ style: "color: red" }>>().toEqualTypeOf<false>();
  expectTypeOf<Own<{ type: "text"; style: "color: red" }>>().toEqualTypeOf<false>();
  expectTypeOf<Own<{ type: "text"; onClick: () => void }>>().toEqualTypeOf<false>();
  expectTypeOf<
    Own<{ type: "text"; ref: (input: HTMLInputElement) => void }>
  >().toEqualTypeOf<false>();
  expectTypeOf<Own<{ nonsense: "given" }>>().toEqualTypeOf<false>();
  expectTypeOf<Own<{ type: "text"; nonsense: "given" }>>().toEqualTypeOf<false>();
});

test("createParts takes as motion only the name of the component that calls it, given plainly or by its variables, and none from a component with no panel", () => {
  type Motion<Of> = PartsOptions<Of, ElementProps<"div", TestStyles>>["motion"];

  expectTypeOf<Motion<"AccordionPanel">>().toEqualTypeOf<"AccordionPanel" | undefined>();
  expectTypeOf<Motion<typeof collapseVariables>>().toEqualTypeOf<"Collapse" | undefined>();
  expectTypeOf<Motion<"Button">>().toEqualTypeOf<undefined>();
});

test.each([
  ["Center", "inline", "data-inline"],
  ["Group", { grow: true }, "data-grow"],
  ["Container", { fluid: "fluid" }, "data-fluid"],
  ["Container", { strategy: "grid" }, "data-strategy"],
  ["SimpleGrid", { autoCols: "auto-fit" }, "data-auto-cols"],
  ["TabsTab", "active", "data-active"],
  ["TabsTab", { indicated: "indicated" }, "data-indicated"],
  ["Button", { variant: "light" }, "data-variant"],
] as const)(
  "%s writes the data attribute a mod names over the value it would write itself, absent included",
  (name, mod, attribute) => {
    const root = rootOf(name, render(name, { mod }));

    expect(valuesOf(root, attribute), attribute).toEqual(
      typeof mod === "string" ? [true] : [Object.values(mod)[0]],
    );
  },
);

function Card(props: JSX.HTMLAttributes<HTMLElement>) {
  return <section {...props} />;
}

test.each(playedPolymorphicComponents)(
  "%s resolves every style prop, display ones included, for a function component its component prop names, which gets the sx- classes and custom properties and no display, hiddenFrom or darkHidden attribute",
  {
    tags: [
      "rule:component-takes-style-prop",
      "rule:library-stylesheet-first-orders",
      "rule:lighthidden-darkhidden-hide",
    ],
  },
  (name) => {
    const html = render(name, {
      component: Card,
      display: "flex",
      hiddenFrom: "sm",
      darkHidden: true,
      p: 4,
    });
    const root = rootOf(name, html);
    const control = controlOf(name, html);
    const styleClassesOf = (element: Element) =>
      classesOf(element).filter(
        (found) => found.startsWith(`${LIBRARY_CLASS_PREFIX}-`) && !defaultColorClasses.has(found),
      );
    const bare = hasItsOwnRootStyles(name) ? [rootOf(name, render(name, { component: Card }))] : [];

    expect(control.tag).toBe("section");
    expect(styleClassesOf(root).sort()).toEqual(
      [
        ...bare.flatMap(styleClassesOf),
        "sx-dark-hidden",
        "sx-display",
        "sx-hidden-from-sm",
        "sx-p",
      ].sort(),
    );
    expect(Object.fromEntries(declarationsIn(valuesOf(root, "style")[0]))).toEqual({
      ...Object.fromEntries(bare.flatMap((own) => declarationsIn(valuesOf(own, "style")[0]))),
      "--sx-display": "flex",
      "--sx-p": inRem(0.25),
    });
    expect(
      [...root.attributes, ...control.attributes].filter(([attribute]) =>
        ["display", "hiddenfrom", "darkhidden"].includes(attribute.toLowerCase()),
      ),
    ).toEqual([]);
  },
);

const stylesApiProps = ["classes", "styles", "vars", "unstyled", "attributes", "mod"];

test.each(playedPolymorphicComponents.filter((name) => name !== "Box"))(
  "%s gives the function its component prop names no Styles API prop, and gives it that part's class, style and every one of its attributes as props",
  { tags: ["rule:component-takes-style-prop"] },
  (name) => {
    const received: string[] = [];
    function Recorded(props: JSX.HTMLAttributes<HTMLElement>) {
      received.push(...Object.keys(props));
      return <section {...props} />;
    }

    const part = controlPartOf(name);
    const html = render(name, {
      component: Recorded,
      classes: { [part]: "from-classes" },
      styles: { [part]: { color: "red" } },
      vars: () => ({ [part]: { "--from-vars": "1" } }),
      unstyled: true,
      attributes: {
        [part]: { title: "from-attributes", "aria-description": "described", "data-from": "x" },
      },
      mod: "marked",
    });
    const control = controlOf(name, html);

    expect(received).toContain("class");
    expect(received.filter((prop) => stylesApiProps.includes(prop))).toEqual([]);
    expect(control.tag).toBe("section");
    expect(classesOf(control)).toContain("from-classes");
    expect(
      classesOf(control).filter((found) => compiled[controlOwnerOf(name)][part].includes(found)),
    ).toEqual([]);
    expect(Object.fromEntries(declarationsIn(valuesOf(control, "style")[0]))).toMatchObject({
      color: "red",
      "--from-vars": "1",
    });
    expect(valuesOf(control, "title")).toEqual(["from-attributes"]);
    expect(valuesOf(control, "aria-description")).toEqual(["described"]);
    expect(valuesOf(control, "data-from")).toEqual(["x"]);
    expect(rootOf(name, html).attributes.map(([attribute]) => attribute)).toContain("data-marked");
  },
);

test.each(
  playedPolymorphicComponents
    .filter((name) => name !== "Box")
    .flatMap((name) => [undefined, null].map((unwritten) => [name, unwritten] as const)),
)(
  "%s gives the function its component prop names the aria attribute attributes gives the root under an aria prop given %s, and a written aria prop over it",
  { tags: ["rule:component-takes-style-prop"] },
  (name, unwritten) => {
    const part = controlPartOf(name);
    const control = controlOf(
      name,
      render(name, {
        component: Card,
        "aria-label": unwritten,
        "aria-description": "from-prop",
        attributes: {
          [part]: { "aria-label": "from-attributes", "aria-description": "from-attributes" },
        },
      }),
    );

    expect(valuesOf(control, "aria-label")).toEqual(["from-attributes"]);
    expect(valuesOf(control, "aria-description")).toEqual(["from-prop"]);
  },
);

test("Box hands the function its component prop names classes, styles, unstyled and attributes, and the root's data attributes alone as props of their own", () => {
  const received: Record<string, unknown>[] = [];
  function Recorded(props: Record<string, unknown>) {
    received.push({ ...props });
    return <section />;
  }

  render("Box", {
    component: Recorded,
    classes: { root: "from-classes" },
    styles: { root: { color: "red" } },
    vars: () => ({ root: { "--from-vars": "1" } }),
    unstyled: true,
    attributes: { root: { title: "from-attributes", "data-from": "x" } },
    mod: "marked",
  });

  const [given] = received;
  expect(
    Object.keys(given ?? {})
      .filter((prop) => stylesApiProps.includes(prop))
      .sort(),
  ).toEqual(["attributes", "classes", "styles", "unstyled"]);
  expect(given).toMatchObject({
    classes: { root: "from-classes" },
    styles: { root: { color: "red", "--from-vars": "1" } },
    unstyled: true,
    attributes: { root: { title: "from-attributes", "data-from": "x" } },
    "data-from": "x",
  });
  expect(given?.["title"]).toBeUndefined();
});

test("Box passes unstyled to the Button its component prop names, so the Button carries none of its compiled classes, and starts with them without it", () => {
  const rootOf = (props: Record<string, unknown>) =>
    rootElementOf(render("Box", { component: library.Button, ...props }));
  const buttonClasses = compiled.Button[builtRootPart];

  expectCompiledClassesFirst("Button", builtRootPart, rootOf({}));
  expect(
    classesOf(rootOf({ unstyled: true })).filter((found) => buttonClasses.includes(found)),
  ).toEqual([]);
});

test("every --sx- declaration the generator draws for a consumer's style or styles.root is a custom property that a style-prop class reads, aliases included", async (context) => {
  await assertProperty(
    context,
    fc.property(stylePropCases, (generated) => {
      const drawn = [...(generated.consumerStyle?.declarations ?? []), ...generated.stylesRoot]
        .map(([property]) => property)
        .filter((property) => styleOverride.test(property));

      expect(drawn.filter((property) => !registeredCustomProperties.has(property))).toEqual([]);
    }),
    { numRuns: generatedRuns },
  );
});

test("every component's source file is covered by the contract skill's table", () => {
  const coveredPaths = readFileSync(join(repositoryRoot, contractSkill), "utf8")
    .split("\n")
    .filter((line) => line.startsWith("| `"))
    .flatMap((row) =>
      [...(row.split(" | ")[0] ?? "").matchAll(/`([^`]+)`/g)].map(([, path]) => path),
    );
  const covered = (file: string) =>
    coveredPaths.some(
      (path) => path === file || file.startsWith(`${path}/`) || matchesGlob(file, path),
    );

  expect(
    components
      .map(([name]) => `packages/core/src/${name}.tsx`)
      .filter((file) => !covered(file))
      .map((file) => `${contractSkill}: no covered-code row covers ${file}.`),
  ).toEqual([]);
});

const containerQuery = /^\(min-width: (-?\d*\.?\d+(?:e[+-]?\d+)?)(px|em|rem)\)$/;
const pixelsPerEm = 16;

function containerClassParts(className: string): { name: string; scope: string } | undefined {
  const [, name = "", scope = ""] =
    new RegExp(`^${LIBRARY_CLASS_PREFIX}-(.+)-c(\\w+)-\\d+$`).exec(className) ?? [];
  return variableNames.some((variable) => variable === name) ? { name, scope } : undefined;
}

function scopesOf(classes: Iterable<string>): Set<string> {
  return new Set([...classes].flatMap((found) => containerClassParts(found)?.scope ?? []));
}

function containerRuleProblems(name: string, html: string): string[] {
  const rendered = new Set(elementsOf(html).flatMap(classesOf));
  const unmarked = elementsOf(html).filter(
    ({ tag, attributes }) =>
      tag === "style" && !attributes.some(([attribute]) => attribute === libraryStyleMark),
  );
  const markProblems = unmarked.map(
    () => `${name}: mark each style element with ${libraryStyleMark}.`,
  );
  return [
    ...markProblems,
    ...rulesOf(html).flatMap((rules) => {
      const sheet = postcss.parse(rules);
      const problems: string[] = [];
      const registered = new Set<string>();
      const read: string[] = [];
      const widths: number[] = [];
      sheet.each((node) => {
        if (node.type === "atrule" && node.name === "property") {
          registered.add(node.params);
          const declared = Object.fromEntries(
            (node.nodes ?? []).flatMap((part) =>
              part.type === "decl" ? [[part.prop, part.value]] : [],
            ),
          );
          if (declared.syntax !== '"*"' || declared.inherits !== "false") {
            problems.push(`${node.params}: register it with syntax "*" and inherits: false.`);
          }
          return;
        }
        const [, amount, unit] =
          node.type === "atrule" ? (containerQuery.exec(node.params) ?? []) : [];
        if (node.type !== "atrule" || node.name !== "container" || amount === undefined) {
          problems.push(
            `${node.toString()}: write only @property and @container (min-width: <length>).`,
          );
          return;
        }
        widths.push(Number(amount) * (unit === "px" ? 1 : pixelsPerEm));
        node.each((rule) => {
          const className =
            rule.type === "rule" ? /^\.([\w-]+)$/.exec(rule.selector)?.[1] : undefined;
          const placed = className === undefined ? undefined : containerClassParts(className);
          if (rule.type !== "rule" || className === undefined || placed === undefined) {
            problems.push(
              `${rule.toString()}: select one class a variable places for a container width.`,
            );
            return;
          }
          read.push(className);
          const declarations = rule.nodes.flatMap((part) =>
            part.type === "decl" ? [`${part.prop}:${part.value}`] : [],
          );
          if (
            JSON.stringify(declarations) !==
            JSON.stringify([`--${placed.name}:var(--${className})`])
          ) {
            problems.push(
              `${className}: set --${placed.name} to var(--${className}) and nothing else.`,
            );
          }
          if (!registered.has(`--${className}`)) problems.push(`--${className}: register it.`);
        });
      });
      const scopes = scopesOf(read);
      return [
        ...problems,
        ...(widths.every((width, index) => index === 0 || width > widths[index - 1])
          ? []
          : [`${name}: write its container widths in ascending order, not ${widths.join(", ")}.`]),
        ...(scopes.size === 1 ? [] : [`${name}: scope one style element's rules to one instance.`]),
        ...(read.some((className) => rendered.has(className))
          ? []
          : [`${name}: put at least one class its container rules read on its own elements.`]),
      ];
    }),
  ];
}

test.each(playedBuiltComponents)(
  "%s marks each style element it renders as the library's, then writes, outside every cascade layer, registrations not inherited and, in ascending container widths, rules that each set a variable's custom property from its own class, for one instance's classes",
  { tags: ["rule:style-component-renders-carries", "rule:stylesheet-starts-one-order"] },
  (name) => {
    expect(containerRuleProblems(name, render(name))).toEqual([]);
  },
);

test.each(playedBuiltComponents)(
  "%s renders no rule that styles a page's own <html> or <body>: none whose subject names an element type, and none that requires no class beside more than custom properties and color-scheme",
  { tags: ["rule:library-styles-page-own"] },
  (name) => {
    expect(
      rulesOf(render(name)).flatMap((rules) => rulesThatStyleThePage(postcss.parse(rules))),
    ).toEqual([]);
  },
);

test.each(playedBuiltComponents)(
  "%s rendered twice on one page scopes the container classes and rules of each copy apart",
  (name) => {
    const html = renderTwiceOnOnePage(name);
    const scopes = scopesOf(elementsOf(html).flatMap(classesOf));
    const ruleScopes = rulesOf(html).map((rules) =>
      [...scopesOf(rules.match(/[\w-]+/g) ?? [])].join(" "),
    );

    expect([0, 2]).toContain(scopes.size);
    expect(
      ruleScopes.filter((scope) => scope === "" || scope.includes(" ")),
      "each style element reads one copy's scope",
    ).toEqual([]);
    expect(new Set(ruleScopes), "the style elements read the copies' scopes").toEqual(scopes);
  },
);

test.each(servedNames)(
  "%s renders under its fixture its rules first, if any, and then one element, the root or, when its styles have a container part, that part with the root as its only element child, before the hidden ones its fixture lists beside the root and, when its fixture names a part that follows the root, one element that carries that part and that the root's aria-controls names",
  (name) => {
    const html = render(name);
    const outer = withoutLeadingRules(html);
    const wrapped = hasItsRootInAContainer(name);
    const first = rootElementOf(outer);
    const inside = outer.slice(outer.indexOf(">") + 1, outer.lastIndexOf("</"));

    const { besideTheRoot = [], followedBy } = fixtureOf(name) ?? {};
    const followers = topLevelMarkup(outer)
      .slice(1 + besideTheRoot.length)
      .map(rootElementOf);

    expect(topLevelTags(html).slice(0, topLevelTags(html).length - followers.length)).toEqual([
      ...(outer === html ? [] : ["style"]),
      first.tag,
      ...besideTheRoot,
    ]);
    expect(
      followers.map((follower) => partsOn(name, follower)),
      "the elements after the root",
    ).toEqual(followedBy === undefined ? [] : [[followedBy]]);
    if (followedBy !== undefined) {
      const ids = followers.flatMap((follower) => valuesOf(follower, "id"));
      expect(ids, "the ids of the element after the root").toHaveLength(1);
      expect(valuesOf(first, "aria-controls"), "the root's aria-controls").toEqual(ids);
    }
    expect(classesOf(first)).toContain(
      builtStableClass(name, wrapped ? containerPart : builtRootPart),
    );
    if (wrapped) {
      expect(topLevelTags(inside)).toHaveLength(1);
      expect(classesOf(rootElementOf(inside))).toContain(builtStableClass(name, builtRootPart));
    }
  },
);

test("every variable drops null, an empty or blank string and a value that holds ;, { or } outside a string or a URL that it closes, writes each value it keeps as one class and the custom property that class reads, and, when its row names the property it feeds, writes each CSS-wide keyword but initial on a property that is not inherited as that keyword's class alone", async (context) => {
  await assertProperty(
    context,
    fc.property(
      fc.constantFrom(...variableRows),
      declaredStyleProp,
      ({ of, name, row }, declared) => {
        const { classes, properties } = builtResolveVariables(
          of,
          { [name]: declared.written },
          undefined,
          () => false,
          {},
        );
        const kept = responsiveKeys.filter(
          (key) => declared.kept[key] !== undefined && (row.responsive || key === baseKey),
        );
        const keywordAt = (key: ResponsiveKey) => {
          const given = declared.kept[key];
          return row.property === undefined ||
            given === undefined ||
            given === "value" ||
            !takesAClass(row.property, given)
            ? undefined
            : given;
        };
        const classOf = (key: (typeof kept)[number]) => {
          const keyword = keywordAt(key);
          const className = variableClass(name, key);
          return keyword === undefined ? className : keywordClass(className, keyword);
        };

        expect(Object.values(properties).filter((css) => /[;{}]/.test(css))).toEqual([]);
        expect(Object.keys(properties).sort()).toEqual(
          kept
            .filter((key) => keywordAt(key) === undefined)
            .map((key) => `--${variableClass(name, key)}`)
            .sort(),
        );
        expect(classes.toSorted()).toEqual(kept.map(classOf).sort());
      },
    ),
    { numRuns: generatedRuns },
  );
});

test("every variable that takes a colour writes a palette of the theme alone, at the theme's primaryShade or the shade it is given", () => {
  const colourRows = variableRows.filter(({ row }) => row.scale === "color");
  const theme = themeModule.createTheme({
    primaryShade: 3,
    colors: { brand: ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"] },
  });
  const writtenAs = (color: string) =>
    colourRows.map(({ of, name }) =>
      Object.values(
        builtResolveVariables(of, { [name]: color }, undefined, () => false, theme).properties,
      ),
    );

  expect(colourRows).not.toEqual([]);
  expect(writtenAs("brand")).toEqual(colourRows.map(() => ["var(--osechi-color-brand-3)"]));
  expect(writtenAs("brand.5")).toEqual(colourRows.map(() => ["var(--osechi-color-brand-5)"]));
});

const ownKeySet: ReadonlySet<string> = new Set(ownAttributeKeys);
const isWrittenValue = (value: unknown): value is string | number | boolean =>
  typeof value === "string" || typeof value === "number" || typeof value === "boolean";

type PartAttributeProps = {
  readonly attributes: Record<string, Record<string, unknown>>;
  readonly direct: Record<string, unknown>;
  readonly lowerBelow: string;
  readonly lowerAria: string;
  readonly ariaDescriptionKey: string;
};

function partAttributeProps(
  cases: readonly PartAttributeCase[],
  controlPart: string,
  rootNullish: unknown,
  ariaDescriptionKey: string,
): PartAttributeProps {
  const attributes: Record<string, Record<string, unknown>> = {};
  const direct: Record<string, unknown> = { "data-below": rootNullish };
  let lowerBelow = "";
  let lowerAria = "";
  for (const entry of cases) {
    const given: Record<string, unknown> = { [entry.consumerKey]: entry.consumerValue };
    if (entry.part === controlPart) {
      lowerBelow = entry.lowerValue;
      lowerAria = entry.lowerValue;
      given["data-below"] = entry.lowerValue;
      given["aria-description"] = entry.lowerValue;
      direct[ariaDescriptionKey] = entry.upperValue;
    }
    for (const [canonical, writtenKey, value] of entry.ownOverrides) {
      given[writtenKey] = value;
      if (entry.part !== controlPart || isWrittenValue(value)) continue;
      if (canonical.startsWith("aria-")) direct[writtenKey] = value;
      else if (value === undefined || value === null) direct[canonical] = value;
    }
    attributes[entry.part] = given;
  }
  return { attributes, direct, lowerBelow, lowerAria, ariaDescriptionKey };
}

function expectPartAttributes({
  name,
  html,
  entry,
  ownByPart,
  controlPart,
  given,
}: {
  readonly name: string;
  readonly html: string;
  readonly entry: PartAttributeCase;
  readonly ownByPart: Readonly<Record<string, readonly OwnAttributes[]>>;
  readonly controlPart: string;
  readonly given: PartAttributeProps;
}) {
  const matched = elementsOf(html).filter((element) => partsOn(name, element).includes(entry.part));
  expect(matched.length, `${name} ${entry.part}: at least one element`).toBeGreaterThan(0);
  for (const [at, element] of matched.entries()) {
    expect(
      valuesOf(element, entry.consumerKey),
      `${name} ${entry.part}: consumer ${entry.consumerKey}`,
    ).toEqual([entry.consumerValue]);
    if (entry.part === controlPart) {
      expect(
        valuesOf(element, "data-below"),
        `${name} ${entry.part}: nullish direct data-below must not hide attributes.${entry.part}`,
      ).toEqual([given.lowerBelow]);
      expect(
        valuesOf(element, "aria-description"),
        `${name} ${entry.part}: unwritten direct ${given.ariaDescriptionKey} must not hide attributes.${entry.part}`,
      ).toEqual([given.lowerAria]);
    }
    for (const [canonical, , value] of entry.ownOverrides) {
      const baselineValue = ownByPart[entry.part]?.[at]?.[canonical];
      if (!isWrittenValue(value) && baselineValue !== undefined) {
        expect(
          valuesOf(element, canonical),
          `${name} ${entry.part}: unwritten ${canonical} must keep component's own value`,
        ).toEqual([baselineValue]);
      }
    }
  }
}

type OwnAttributes = Readonly<Record<string, string | true>>;

function ownAttributesByPart(name: string): Record<string, OwnAttributes[]> {
  const ownByPart: Record<string, OwnAttributes[]> = {};
  for (const element of elementsOf(render(name))) {
    const [part] = partsOn(name, element);
    if (part === undefined) continue;
    const own: Record<string, string | true> = {};
    for (const [key, value] of element.attributes) {
      const lower = key.toLowerCase();
      if (ownKeySet.has(lower)) own[lower] = value;
    }
    ownByPart[part] = [...(ownByPart[part] ?? []), own];
  }
  return ownByPart;
}

test.for(playedBuiltComponents)(
  "%s keeps each aria attribute it writes on its control part when a consumer passes that attribute directly as null, undefined, an array or an object",
  (name) => {
    const controlPart = controlPartOf(name);
    const own = ownAttributesByPart(name)[controlPart]?.[0] ?? {};
    for (const [key, baseline] of Object.entries(own)) {
      if (!key.startsWith("aria-")) continue;
      for (const unwritten of unwrittenAttributeValues) {
        const html = render(name, { [key]: unwritten });
        const element = elementsOf(html).find((candidate) =>
          partsOn(name, candidate).includes(controlPart),
        );
        expect(
          element === undefined ? undefined : valuesOf(element, key),
          `${name} ${controlPart}: ${key}=${JSON.stringify(unwritten) ?? "undefined"} must keep ${key}="${String(baseline)}"`,
        ).toEqual([baseline]);
      }
    }
  },
);

test.for(servedNames)(
  "%s merges attributes.<part> for every part in any case, keeps a component's own or lower-source attribute when a higher source passes an unwritten value, and lets a written consumer attribute win",
  async (name, context) => {
    const parts = partsOf(name);
    const controlPart = controlPartOf(name);
    const ownByPart = ownAttributesByPart(name);
    const ownKeysByPart = Object.fromEntries(
      parts.map((part) => [
        part,
        [...new Set((ownByPart[part] ?? []).flatMap((own) => Object.keys(own)))],
      ]),
    );

    await assertProperty(
      context,
      fc.property(
        partAttributeCases(parts, ownKeysByPart),
        fc.constantFrom(undefined, null),
        inAnyCase("aria-description"),
        (cases, rootNullish, ariaDescriptionKey) => {
          const given = partAttributeProps(cases, controlPart, rootNullish, ariaDescriptionKey);
          const html = render(name, { attributes: given.attributes, ...given.direct });
          for (const entry of cases) {
            expectPartAttributes({ name, html, entry, ownByPart, controlPart, given });
          }
        },
      ),
      { numRuns: 50 },
    );
  },
);

const classesOfRule = (rule: RegExp): ReadonlySet<string> =>
  new Set(
    libraryOutputs.flatMap(({ stylesheet }) =>
      [...stylesheet.matchAll(rule)].map(([, className]) => className),
    ),
  );

const ringOnFocus = classesOfRule(/\.([\w-]+):focus-visible(?::?:before)?\{outline-style:solid\}/g);
const alwaysSolid = classesOfRule(/\.([\w-]+)\{outline-style:solid\}/g);
const wideOnFocus = classesOfRule(
  /\.([\w-]+):focus-visible\{outline-width:calc\(0\.125rem \* var\(--osechi-scale\)\)\}/g,
);

const wideAroundAFocusedField = classesOfRule(
  /\.([\w-]+)\[data-field-box\]:has\(:is\(input,\s?select\):focus-visible\)\{outline-width:calc\(0\.125rem \* var\(--osechi-scale\)\)\}/g,
);

const ringAroundAFocusedButton = classesOfRule(
  /\.([\w-]+):has\(> button:focus-visible\)\{outline-style:solid\}/g,
);

const ruleMatches = (rule: RegExp): readonly (readonly string[])[] =>
  libraryOutputs.flatMap(({ stylesheet }) => [...stylesheet.matchAll(rule)]);

const passesTheFocusOn = ruleMatches(
  /\.([\w-]+):has\(((?:> \* )?)> :focus-visible\)\{(--[\w-]+-outline):solid\}/g,
).map(([, className, between, outline]) => ({
  className,
  below: between === "" ? 1 : 2,
  outline,
}));
const takesTheFocus = ruleMatches(
  /\.([\w-]+)(?:::after)?\{outline-style:var\((--[\w-]+-outline)\)\}/g,
).map(([, className, outline]) => ({ className, outline }));
const givesItsFocusToItsThumb = classesOfRule(
  /\.([\w-]+):focus-visible\{--color-slider-outline:solid\}/g,
);
const takesTheFocusOfItsRoot = classesOfRule(
  /\.([\w-]+)::?after\{outline-style:var\(--color-slider-outline\)\}/g,
);

const rowRingOnFocus = classesOfRule(
  /\.([\w-]+):is\(\[role="treeitem"\]:focus-visible > \*\)\{outline-style:solid\}/g,
);

const carries = (element: Element, rule: ReadonlySet<string>) =>
  classesOf(element).some((found) => rule.has(found));

const drawsTheRing = (element: Element, next: Element | undefined) =>
  carries(element, ringOnFocus) ||
  (carries(element, alwaysSolid) && carries(element, wideOnFocus)) ||
  (next !== undefined &&
    valuesOf(element, "role").includes("treeitem") &&
    carries(next, rowRingOnFocus));

const isDisplayNone = ([property, value]: readonly [string, string]) =>
  property === "display" && value === "none";

function tabReaches(element: Element): boolean {
  const has = (name: string) => valuesOf(element, name).length > 0;
  const [tabIndex] = valuesOf(element, "tabindex");
  if (declarationsIn(valuesOf(element, "style")[0]).some(isDisplayNone)) return false;
  if (has("disabled") || valuesOf(element, "type").includes("hidden") || tabIndex === "-1") {
    return false;
  }
  return (
    tabIndex !== undefined ||
    ["button", "input", "select", "textarea"].includes(element.tag) ||
    (element.tag === "a" && has("href"))
  );
}

function inputsWithARingAround(html: string): ReadonlySet<number> {
  const elements = elementsOf(html);
  const depths = depthsOf(html);
  return new Set(
    elements.flatMap((holder, at) => {
      const after = depths.findIndex((depth, later) => later > at && depth <= depths[at]);
      const end = after === -1 ? elements.length : after;
      const drawn = takesTheFocus.filter(({ className }) =>
        elements.slice(at, end).some((element) => classesOf(element).includes(className)),
      );
      return passesTheFocusOn
        .filter(
          ({ className, outline }) =>
            classesOf(holder).includes(className) && drawn.some((ring) => ring.outline === outline),
        )
        .flatMap(({ below }) =>
          [...depths.keys()].filter(
            (inside) => inside > at && inside < end && depths[inside] === depths[at] + below,
          ),
        );
    }),
  );
}

test.each(playedComponents)(
  "%s draws the focus ring on each element that Tab reaches in the server's markup",
  (name) => {
    const html = render(name);
    const elements = elementsOf(html);
    const { ringDrawnBy } = fixtureOf(name) ?? {};
    const drawsTheRingAroundIt = (element: Element) =>
      valuesOf(element, "data-field-box").length > 0 &&
      carries(element, alwaysSolid) &&
      carries(element, wideAroundAFocusedField);
    const ringedInputs = inputsWithARingAround(html);
    const ringed =
      ringDrawnBy !== undefined && elementsOf(render(ringDrawnBy)).some(drawsTheRingAroundIt);
    const buttonRinged =
      ringDrawnBy !== undefined &&
      elementsOf(render(ringDrawnBy)).some((element) => carries(element, ringAroundAFocusedButton));
    const thumbIsRinged = elements.some((element) => carries(element, takesTheFocusOfItsRoot));
    const withoutARing = elements
      .filter(
        (element, at) =>
          tabReaches(element) &&
          !drawsTheRing(element, elements[at + 1]) &&
          !(element.tag === "input" && (ringed || ringedInputs.has(at))) &&
          !(buttonRinged && element.tag === "button"),
      )
      .filter((element) => !(carries(element, givesItsFocusToItsThumb) && thumbIsRinged))
      .map((element) => `<${element.tag}> with the classes ${classesOf(element).join(" ")}`);

    expect(
      withoutARing,
      "Write the four outline lines of packages/core/src/focus-ring.stylex.ts in the part's styles.",
    ).toEqual([]);
  },
);

test("each contract file plays its own share of the components", () => {
  expect(expect.getState().testPath).toBe(join(repositoryRoot, playedFile()));
});

test("one contract file plays few enough components to end in time", () => {
  expect(
    builtComponents.filter(isOfThisFile).length,
    "Too many components share this file. Add one more component-contract file, name it in contractFiles of packages/core/tests/contract-share.ts, and share the files out over two runs in the checks.ts of verify-component-contract.",
  ).toBeLessThanOrEqual(mostComponentsInAContractFile);
});
