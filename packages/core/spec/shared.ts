import { expect } from "vite-plus/test";
import { breakpointPixels, computed, hidden, testColours } from "#/spec/fixtures.ts";
import {
  type ComponentPath,
  type ContractId,
  type Fixture,
  type FunctionEntry,
  type GapItem,
  linkRoot,
  type Missing,
  type Pinned,
  type Props,
  type Reference,
  type Rendered,
} from "#/spec/format.ts";

const sharedPromises = [
  "parts",
  "mod",
  "mod over the component's data attributes",
  "variant",
  "size",
  "vars",
  "attributes",
  "classes as a function",
  "styles as a function",
  "style as a list",
  "style as a function",
  "renderRoot",
  "static classes",
  "static varsResolver",
  "extend and withProps",
  "theme defaults",
  "theme classes",
  "theme styles",
] as const;

export type SharedPromise = (typeof sharedPromises)[number];

const sharedIds = {
  parts: "parts.stable-class",
  mod: "mod.list",
  "mod over the component's data attributes": "mod.over-own",
  variant: "variant.data",
  size: "size.data",
  vars: "vars.function",
  attributes: "attributes.per-part",
  "classes as a function": "classes.function",
  "styles as a function": "styles.function",
  "style as a list": "style.list",
  "style as a function": "style.function",
  renderRoot: "render-root.props",
  "static classes": "statics.classes",
  "static varsResolver": "statics.vars-resolver",
  "extend and withProps": "statics.extend-with-props",
  "theme defaults": "theme.defaults",
  "theme classes": "theme.classes",
  "theme styles": "theme.styles",
} as const satisfies Record<SharedPromise, `${string}.${string}`>;

type FactoryPromise =
  | "static classes"
  | "static varsResolver"
  | "extend and withProps"
  | "theme defaults"
  | "theme classes"
  | "theme styles";

type SharedFor<R extends Reference> = Exclude<
  SharedPromise,
  | (R["variables"] extends readonly [] ? "vars" | "static varsResolver" : never)
  | (R extends { readonly factory: false } ? FactoryPromise : never)
  | (R extends { readonly polymorphic: false } ? "renderRoot" : never)
  | (R extends { readonly stateFromTheSdk: true }
      ? "mod over the component's data attributes"
      : never)
>;

export type SharedSuite<R extends Reference> = {
  readonly component: ComponentPath;
  readonly reference: R;
  readonly fixture: (props: Props) => Fixture;
  readonly statuses: { readonly [Promise in SharedFor<R>]: "holds" | GapItem };
};

type Shared = Pick<FunctionEntry, "says" | "fixture" | "assert"> & {
  readonly pin: Pinned | Missing;
};

const { salmon, olive } = testColours;

function kebabCase(name: string): string {
  return name.replace(/(?!^)[A-Z]/g, "-$&").toLowerCase();
}

function contractId(component: ComponentPath, promise: `${string}.${string}`): ContractId {
  const [unit = component, member] = component.split(".");
  return (
    member === undefined
      ? `${unit}.${promise}`
      : `${unit}.${kebabCase(member)}.${promise.replace(".", "-")}`
  ) as ContractId;
}

function themeKeyOf(component: ComponentPath): string {
  return component.replace(".", "");
}

function staticOf(
  exports: Readonly<Record<string, unknown>>,
  component: ComponentPath,
  name: string,
): unknown {
  const path = [...component.split("."), name];
  return path.reduce<unknown>((from, key) => Reflect.get(Object(from), key), exports);
}

function sharedChecks<R extends Reference>({
  component,
  reference,
  fixture,
}: SharedSuite<R>): Record<SharedPromise, Shared | undefined> {
  const parts = [...reference.parts].sort();
  const firstVariable = reference.variables.at(0);
  const plain = fixture({});
  const themed = (theme: Props): Fixture => ({ ...plain, provider: { unbuilt: { theme } } });
  const onEveryPart = (value: (part: string) => unknown) =>
    Object.fromEntries(reference.parts.map((part) => [part, value(part)]));
  return {
    parts: {
      says: `renders exactly the reference's parts, ${parts.join(", ")}, each with its stable class`,
      fixture: plain,
      assert: (rendered) => {
        expect(rendered.parts(), "parts").toEqual(parts);
      },
      pin: "parts: expected",
    },
    mod: {
      says: 'mod given ["test", { test2: true, test3: false }] writes data-test and data-test2 on the root, and no data-test3',
      fixture: fixture({ mod: ["test", { test2: true, test3: false }] }),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-test"), "mod writes data-test").toBe(true);
        expect(root.hasAttribute("data-test2"), "mod writes data-test2").toBe(true);
        expect(root.hasAttribute("data-test3"), "mod leaves out data-test3").toBe(false);
      },
      pin: "mod writes data-test: expected false to be true",
    },
    "mod over the component's data attributes": {
      says: "a mod naming each data attribute the component writes on its root under its fixture writes the mod's value over the component's",
      fixture: plain,
      assert: ({ root, update }) => {
        const written = root.getAttributeNames().filter((name) => name.startsWith("data-"));
        update({ mod: Object.fromEntries(written.map((name) => [name, "from-the-mod"])) });
        expect(
          written.filter((name) => root.getAttribute(name) !== "from-the-mod"),
          "data attributes the mod did not write",
        ).toEqual([]);
      },
      pin: "data attributes the mod did not write: expected [",
    },
    variant: {
      says: 'variant="__test-variant" writes data-variant="__test-variant" on the root',
      fixture: fixture({ variant: "__test-variant" }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-variant"), "data-variant").toBe("__test-variant");
      },
      pin: "data-variant: expected",
    },
    size: {
      says: 'size="__test-size" writes data-size="__test-size", and size="5rem" writes none',
      fixture: fixture({ size: "__test-size" }),
      assert: ({ root, update }) => {
        expect(root.getAttribute("data-size"), "data-size").toBe("__test-size");
        update({ size: "5rem" });
        expect(root.hasAttribute("data-size"), "data-size for a length").toBe(false);
      },
      pin: "data-size: expected null to be '__test-size'",
    },
    vars:
      firstVariable === undefined
        ? undefined
        : {
            says: `vars given a function puts ${firstVariable} on the root, over the component's own`,
            fixture: fixture({ vars: () => ({ root: { [firstVariable]: "3.25rem" } }) }),
            assert: ({ root }) => {
              expect(getComputedStyle(root).getPropertyValue(firstVariable), "vars").toBe(
                "3.25rem",
              );
            },
            pin: "vars: expected",
          },
    attributes: {
      says: `attributes puts data-test-id on each of ${reference.parts.join(", ")}`,
      fixture: fixture({ attributes: onEveryPart((part) => ({ "data-test-id": part })) }),
      assert: ({ container }) => {
        expect(
          reference.parts.filter((part) => !container.querySelector(`[data-test-id="${part}"]`)),
          "parts without their attributes",
        ).toEqual([]);
      },
      pin: "parts without their attributes: expected [",
    },
    "classes as a function": {
      says: "classes given a function of the theme and the props puts its classes on each part",
      fixture: fixture({
        "data-test": "__test",
        classes: (_theme: unknown, props: Record<string, unknown>) =>
          onEveryPart((part) => `test-${String(props["data-test"])}-${part}`),
      }),
      assert: ({ container }) => {
        expect(
          reference.parts.filter((part) => !container.querySelector(`.test-__test-${part}`)),
          "parts without their classes",
        ).toEqual([]);
      },
      pin: "parts without their classes: expected [",
    },
    "styles as a function": {
      says: "styles given a function of the theme and the props puts its declarations on the root",
      fixture: fixture({
        "data-test": salmon,
        styles: (_theme: unknown, props: Record<string, unknown>) =>
          onEveryPart(() => ({ "outline-color": String(props["data-test"]) })),
      }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).outlineColor, "styles.root").toBe(salmon);
      },
      pin: "styles.root: expected",
    },
    "style as a list": {
      says: "style given a list of objects merges them in order on the root, a later object winning",
      fixture: fixture({ style: [{ color: salmon, background: salmon }, { background: olive }] }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).color, "style list's first object").toBe(salmon);
        expect(getComputedStyle(root).backgroundColor, "style list's later object").toBe(olive);
      },
      pin: "style list's first object: expected",
    },
    "style as a function": {
      says: "style given a function receives the theme, and its object reaches the root",
      fixture: fixture({
        style: (theme: unknown) => ({ background: theme === undefined ? "" : olive }),
      }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).backgroundColor, "style function").toBe(olive);
      },
      pin: "style function: expected",
    },
    renderRoot:
      reference.polymorphic === false
        ? undefined
        : {
            says: "renderRoot is given the root's props, and the root it returns renders with the root's classes",
            fixture: fixture({ renderRoot: linkRoot }),
            assert: ({ root, classOf }) => {
              expect(root.localName, "renderRoot").toBe("a");
              expect(
                root.classList.contains(classOf({ part: "root" })),
                "renderRoot's root class",
              ).toBe(true);
            },
            pin: "renderRoot: expected",
          },
    "static classes": {
      says: `${component}.classes maps each part to its stable class`,
      fixture: plain,
      assert: ({ exports, classOf }) => {
        expect(staticOf(exports, component, "classes"), "static classes").toEqual(
          onEveryPart((part) => classOf({ part })),
        );
      },
      pin: "static classes: expected undefined to deeply equal",
    },
    "static varsResolver":
      firstVariable === undefined
        ? undefined
        : {
            says: `${component}.varsResolver is a function`,
            fixture: plain,
            assert: ({ exports }) => {
              expect(typeof staticOf(exports, component, "varsResolver"), "varsResolver").toBe(
                "function",
              );
            },
            pin: "varsResolver: expected 'undefined' to be 'function'",
          },
    "extend and withProps": {
      says: `${component}.extend gives back the entry it is given, and ${component}.withProps gives a component whose unset props are the ones it fixes, the caller's winning`,
      fixture: { ...plain, withProps: { "data-fixed": "fixed" } },
      assert: ({ root, update, exports }) => {
        const entry = { defaultProps: {} };
        const extend: unknown = staticOf(exports, component, "extend");
        expect(Reflect.apply(Object(extend), undefined, [entry]), "extend").toBe(entry);
        expect(root.getAttribute("data-fixed"), "withProps").toBe("fixed");
        update({ "data-fixed": "caller" });
        expect(root.getAttribute("data-fixed"), "caller's prop over withProps").toBe("caller");
      },
      pin: { export: `${component}.withProps` },
    },
    "theme defaults": {
      says: "a theme's components defaults fill a prop the caller leaves unset, and the caller's wins",
      fixture: themed({
        components: { [themeKeyOf(component)]: { defaultProps: { "data-from-theme": "theme" } } },
      }),
      assert: ({ root, update }) => {
        expect(root.getAttribute("data-from-theme"), "theme default").toBe("theme");
        update({ "data-from-theme": "caller" });
        expect(root.getAttribute("data-from-theme"), "caller's prop").toBe("caller");
      },
      pin: "theme default: expected null to be 'theme'",
    },
    "theme classes": {
      says: `a theme's components classes reach each of ${reference.parts.join(", ")} beside the caller's`,
      fixture: {
        ...fixture({ classes: onEveryPart((part) => `from-the-caller-${part}`) }),
        provider: {
          unbuilt: {
            theme: {
              components: {
                [themeKeyOf(component)]: {
                  classes: onEveryPart((part) => `from-the-theme-${part}`),
                },
              },
            },
          },
        },
      },
      assert: ({ container }) => {
        expect(
          reference.parts.filter(
            (part) => !container.querySelector(`.from-the-theme-${part}.from-the-caller-${part}`),
          ),
          "parts without the theme's class beside the caller's",
        ).toEqual([]);
      },
      pin: "parts without the theme's class beside the caller's: expected [",
    },
    "theme styles": {
      says: "a theme's components styles and vars reach the root under the caller's",
      fixture: {
        ...fixture({
          styles: { root: { color: olive } },
          vars: () => ({ root: { "--spec-both": "caller" } }),
        }),
        provider: {
          unbuilt: {
            theme: {
              components: {
                [themeKeyOf(component)]: {
                  styles: { root: { color: salmon, "outline-color": salmon } },
                  vars: () => ({ root: { "--spec-both": "theme", "--spec-theme": "theme" } }),
                },
              },
            },
          },
        },
      },
      assert: ({ root }) => {
        const style = getComputedStyle(root);
        expect(style.outlineColor, "theme styles").toBe(salmon);
        expect(style.color, "caller's styles over the theme's").toBe(olive);
        expect(style.getPropertyValue("--spec-theme"), "theme vars").toBe("theme");
        expect(style.getPropertyValue("--spec-both"), "caller's vars over the theme's").toBe(
          "caller",
        );
      },
      pin: "theme styles: expected",
    },
  };
}

export function sharedSuite<const R extends Reference>(suite: SharedSuite<R>): FunctionEntry<R>[] {
  const checks = sharedChecks(suite);
  const statuses: Partial<Record<SharedPromise, "holds" | GapItem>> = suite.statuses;
  return sharedPromises.flatMap((key): FunctionEntry<R>[] => {
    const shared = checks[key];
    const status = statuses[key];
    if (shared === undefined || status === undefined) return [];
    return [
      {
        id: contractId(suite.component, sharedIds[key]),
        says: shared.says,
        about: key === "parts" ? "every part" : `shared ${key}`,
        fixture: shared.fixture,
        assert: shared.assert,
        status: status === "holds" ? "holds" : { until: status, fails: shared.pin },
      },
    ];
  });
}

type StyleProp = readonly [
  prop: string,
  value: string | number,
  properties: readonly string[],
  computed: string,
];

const sides = (property: string) =>
  [`${property}-top`, `${property}-right`, `${property}-bottom`, `${property}-left`] as const;
const inline = (property: string) => [`${property}-left`, `${property}-right`] as const;
const block = (property: string) => [`${property}-top`, `${property}-bottom`] as const;

const stylePropGroups: readonly (readonly [
  group: string,
  area: string,
  props: readonly StyleProp[],
])[] = [
  [
    "margin",
    "margins",
    [
      ["m", 1, sides("margin"), "1px"],
      ["mx", 2, inline("margin"), "2px"],
      ["my", 3, block("margin"), "3px"],
      ["mt", 4, ["margin-top"], "4px"],
      ["mb", 5, ["margin-bottom"], "5px"],
      ["ml", 6, ["margin-left"], "6px"],
      ["mr", 7, ["margin-right"], "7px"],
      ["ms", 8, ["margin-left"], "8px"],
      ["me", 9, ["margin-right"], "9px"],
      ["mis", 10, ["margin-left"], "10px"],
      ["mie", 11, ["margin-right"], "11px"],
    ],
  ],
  [
    "padding",
    "paddings",
    [
      ["p", 21, sides("padding"), "21px"],
      ["px", 2, inline("padding"), "2px"],
      ["py", 3, block("padding"), "3px"],
      ["pt", 4, ["padding-top"], "4px"],
      ["pb", 5, ["padding-bottom"], "5px"],
      ["pl", 6, ["padding-left"], "6px"],
      ["pr", 7, ["padding-right"], "7px"],
      ["ps", 8, ["padding-left"], "8px"],
      ["pe", 9, ["padding-right"], "9px"],
      ["pis", 10, ["padding-left"], "10px"],
      ["pie", 11, ["padding-right"], "11px"],
    ],
  ],
  [
    "colour and opacity",
    "colors",
    [
      ["c", salmon, ["color"], salmon],
      ["bg", olive, ["background-color"], olive],
      ["opacity", 0.5, ["opacity"], "0.5"],
    ],
  ],
  [
    "font and text",
    "fonts",
    [
      ["ff", "Georgia, serif", ["font-family"], "Georgia, serif"],
      ["fz", 13, ["font-size"], "13px"],
      ["fw", 700, ["font-weight"], "700"],
      ["lts", 3, ["letter-spacing"], "3px"],
      ["ta", "right", ["text-align"], "right"],
      ["lh", "21px", ["line-height"], "21px"],
      ["fs", "italic", ["font-style"], "italic"],
      ["tt", "uppercase", ["text-transform"], "uppercase"],
      ["td", "underline", ["text-decoration-line"], "underline"],
    ],
  ],
  [
    "size",
    "sizes",
    [
      ["w", 111, ["width"], "111px"],
      ["miw", 12, ["min-width"], "12px"],
      ["maw", 13, ["max-width"], "13px"],
      ["h", 114, ["height"], "114px"],
      ["mih", 15, ["min-height"], "15px"],
      ["mah", 16, ["max-height"], "16px"],
    ],
  ],
  [
    "border and background",
    "borders-and-background",
    [
      ["bd", `2px solid ${salmon}`, sides("border").map((side) => `${side}-width`), "2px"],
      ["bdrs", 7, ["border-top-left-radius", "border-bottom-right-radius"], "7px"],
      ["bgsz", "10px 20px", ["background-size"], "10px 20px"],
      ["bgp", "30px 40px", ["background-position"], "30px 40px"],
      ["bgr", "no-repeat", ["background-repeat"], "no-repeat"],
      ["bga", "fixed", ["background-attachment"], "fixed"],
    ],
  ],
  [
    "position and display",
    "position",
    [
      ["pos", "sticky", ["position"], "sticky"],
      ["top", 1, ["top"], "1px"],
      ["left", 2, ["left"], "2px"],
      ["bottom", 3, ["bottom"], "3px"],
      ["right", 4, ["right"], "4px"],
      ["inset", 5, ["top", "right", "bottom", "left"], "5px"],
      ["display", "flow-root", ["display"], "flow-root"],
      ["flex", "1 1 7px", ["flex-basis"], "7px"],
    ],
  ],
];

export const stylePropCases = stylePropGroups.flatMap(([, , props]) => props);

export function settled(element: HTMLElement, property: string): string {
  for (const animation of element.getAnimations()) {
    if (animation instanceof CSSTransition) animation.finish();
  }
  return computed(element, property);
}

export function expectStyleProps(
  { root, update }: Pick<Rendered, "root" | "update">,
  props: readonly StyleProp[] = stylePropCases,
): void {
  const valuesOf = (properties: readonly string[]) =>
    properties.map((property) => settled(root, property));
  for (const [prop, value, properties, expected] of props) {
    const baseline = valuesOf(properties);
    expect(baseline, `${prop} not given`).not.toContain(expected);
    update({ [prop]: value });
    expect(valuesOf(properties), prop).toEqual(properties.map(() => expected));
    update({ [prop]: undefined });
    expect(valuesOf(properties), `${prop} taken away`).toEqual(baseline);
  }
}

export function stylePropEntries<R extends Reference>(
  component: ComponentPath,
  fixture: Fixture,
): FunctionEntry<R>[] {
  return stylePropGroups.map(([group, area, props]): FunctionEntry<R> => ({
    id: contractId(component, `style-props.${area}`),
    says: `the style props of ${group}, ${props.map(([prop]) => prop).join(", ")}, each change their properties on the root, which take back their values when the prop is taken away`,
    about: "every part",
    fixture,
    assert: (rendered) => expectStyleProps(rendered, props),
    status: "holds",
  }));
}

type Promised = Pick<FunctionEntry, "says" | "fixture" | "assert"> & {
  readonly id: `${string}.${string}`;
};

export const still = { style: { transition: "none" } } as const;

type RootSuite = {
  readonly component: ComponentPath;
  readonly fixture: (props: Props) => Fixture;
};

async function shownOnlyWhere(
  { root, update, atWidth }: Rendered,
  prop: "hiddenFrom" | "visibleFrom",
): Promise<void> {
  const shown = computed(root, "display");
  expect(shown, "display with no visibility prop").not.toBe("none");
  const [above, below] = prop === "hiddenFrom" ? ["none", shown] : [shown, "none"];
  for (const [name, width] of Object.entries(breakpointPixels)) {
    update({ [prop]: name });
    await atWidth(width, () =>
      expect(computed(root, "display"), `${name} at ${width}px`).toBe(above),
    );
    await atWidth(width - 1, () =>
      expect(computed(root, "display"), `${name} below ${width}px`).toBe(below),
    );
  }
}

function promises({ component, fixture }: RootSuite): readonly Promised[] {
  let given: unknown;
  const inScheme = (scheme: "light" | "dark"): Fixture => ({
    ...fixture({}),
    provider: { props: { defaultColorScheme: scheme } },
  });
  return [
    {
      id: "root.class",
      says: "class lands on the root beside the class of its part",
      fixture: fixture({ class: "spec-consumer" }),
      assert: ({ root, classOf }) => {
        expect(root.classList.contains("spec-consumer"), "the given class").toBe(true);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      },
    },
    {
      id: "root.others",
      says: "an attribute the component does not read, such as data-given or title, lands on the root",
      fixture: fixture({ "data-given": "given", title: "title" }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-given"), "data-given").toBe("given");
        expect(root.getAttribute("title"), "title").toBe("title");
      },
    },
    {
      id: "root.id",
      says: 'id="spec-root" lands on the root',
      fixture: fixture({ id: "spec-root" }),
      assert: ({ root }) => {
        expect(root.id, "id").toBe("spec-root");
      },
    },
    {
      id: "root.ref",
      says: "ref receives the root element",
      fixture: fixture({ ref: (element: unknown) => (given = element) }),
      assert: ({ root }) => {
        expect(given, "the element ref receives").toBe(root);
      },
    },
    {
      id: "style.object",
      says: "style given an object puts its declarations on the root",
      fixture: fixture({ style: { color: salmon } }),
      assert: ({ root }) => {
        expect(computed(root, "color"), "style").toBe(salmon);
      },
    },
    {
      id: "style.list-of-functions",
      says: "style given a list of functions calls each with the theme, a later result winning",
      fixture: fixture({
        style: [
          (theme: unknown) => ({ color: olive, "outline-color": theme === undefined ? "" : olive }),
          () => ({ color: salmon }),
        ],
      }),
      assert: ({ root }) => {
        expect(computed(root, "outline-color"), "the first function, given the theme").toBe(olive);
        expect(computed(root, "color"), "the later function").toBe(salmon);
      },
    },
    {
      id: "visibility.hidden-from",
      says: "hiddenFrom hides the root at and above its breakpoint and shows it below, for each of xs to xl",
      fixture: fixture({}),
      assert: (rendered) => shownOnlyWhere(rendered, "hiddenFrom"),
    },
    {
      id: "visibility.visible-from",
      says: "visibleFrom shows the root at and above its breakpoint and hides it below, for each of xs to xl",
      fixture: fixture({}),
      assert: (rendered) => shownOnlyWhere(rendered, "visibleFrom"),
    },
    ...(["light", "dark"] as const).map((scheme): Promised => {
      const [own, other] =
        scheme === "light" ? ["lightHidden", "darkHidden"] : ["darkHidden", "lightHidden"];
      return {
        id: `visibility.${scheme}-hidden`,
        says: `in the ${scheme} scheme ${own} hides the root, and ${own}={false} and ${other} show it`,
        fixture: inScheme(scheme),
        assert: ({ root, update }) => {
          update({ [own]: true });
          expect(hidden(root), own).toBe(true);
          update({ [own]: false });
          expect(hidden(root), `${own}={false}`).toBe(false);
          update({ [own]: undefined, [other]: true });
          expect(hidden(root), other).toBe(false);
        },
      };
    }),
    {
      id: "mod.string",
      says: 'mod="test" writes data-test on the root',
      fixture: fixture({ mod: "test" }),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-test"), "data-test").toBe(true);
      },
    },
    {
      id: "mod.record",
      says: "mod given { test: true, test2: false } writes data-test and no data-test2",
      fixture: fixture({ mod: { test: true, test2: false } }),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-test"), "data-test").toBe(true);
        expect(root.hasAttribute("data-test2"), "data-test2").toBe(false);
      },
    },
    {
      id: "classes.object",
      says: "classes given { root } puts that class on the root",
      fixture: fixture({ classes: { root: "test-root" } }),
      assert: ({ root }) => {
        expect(root.classList.contains("test-root"), "classes.root").toBe(true);
      },
    },
    {
      id: "styles.object",
      says: "styles given { root } puts its declarations on the root, over the root's own",
      fixture: fixture({ styles: { root: { display: "grid", color: salmon } } }),
      assert: ({ root }) => {
        expect(computed(root, "display"), "styles.root over the root's own").toBe("grid");
        expect(computed(root, "color"), "styles.root").toBe(salmon);
      },
    },
    {
      id: "theme.styles-function",
      says: "a theme's components styles given a function of the theme and the props puts its declarations on the root",
      fixture: {
        ...fixture({ "data-test": salmon }),
        provider: {
          unbuilt: {
            theme: {
              components: {
                [themeKeyOf(component)]: {
                  styles: (_theme: unknown, props: Record<string, unknown>) => ({
                    root: { "outline-color": String(props["data-test"]) },
                  }),
                },
              },
            },
          },
        },
      },
      assert: ({ root }) => {
        expect(computed(root, "outline-color"), "theme styles").toBe(salmon);
      },
    },
  ];
}

export function rootPromises<R extends Reference>(suite: RootSuite): FunctionEntry<R>[] {
  return [
    ...promises(suite).map(({ id, ...promised }): FunctionEntry<R> => ({
      id: contractId(suite.component, id),
      about: "every part",
      ...promised,
      status: "holds",
    })),
    ...stylePropEntries<R>(suite.component, suite.fixture(still)),
  ];
}

export const layoutStatuses = {
  parts: "holds",
  mod: "holds",
  "mod over the component's data attributes": "holds",
  variant: "holds",
  size: "holds",
  vars: "holds",
  attributes: "holds",
  "classes as a function": "holds",
  "styles as a function": "holds",
  "style as a list": "holds",
  "style as a function": "holds",
  renderRoot: "holds",
  "static classes": "foundations 19",
  "static varsResolver": "foundations 20",
  "extend and withProps": "holds",
  "theme defaults": "holds",
  "theme classes": "holds",
  "theme styles": "holds",
} as const satisfies Record<SharedPromise, "holds" | GapItem>;
