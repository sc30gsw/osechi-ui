import { expect } from "vite-plus/test";
import { computed, fixture, givesBackItsEntry, staticOf, testColours } from "#/spec/fixtures.ts";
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
  | (R extends { readonly varsResolver: false } ? "static varsResolver" : never)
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
  readonly otherPartsWith?: Props;
  readonly partsElsewhere?: readonly R["parts"][number][];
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

export function themeKeyOf(component: ComponentPath): string {
  return component.replace(".", "");
}

const awaitsVarsResolver: ReadonlySet<string> = new Set([
  "AlphaSlider",
  "DeviceFrame",
  "HueSlider",
  "OverflowList",
  "PaginationRoot",
  "PasswordInput",
  "Spoiler",
  "Stat",
  "StatusIcon",
  "Stepper",
  "StepperStep",
]);

function sharedChecks<R extends Reference>({
  component,
  reference,
  fixture,
  otherPartsWith,
  partsElsewhere = [],
}: SharedSuite<R>): Record<SharedPromise, Shared | undefined> {
  const shown = reference.parts.filter((part) => !partsElsewhere.includes(part));
  const parts = [...shown].sort();
  const firstVariable = reference.variables.at(0);
  const plain = fixture({});
  const themed = (theme: Props): Fixture => ({ ...plain, provider: { unbuilt: { theme } } });
  const onEveryPart = (value: (part: string) => unknown) =>
    Object.fromEntries(shown.map((part) => [part, value(part)]));
  const partsThat = ({ update }: Rendered, find: () => readonly string[]) => {
    const found = find();
    if (otherPartsWith === undefined) return [...found];
    update(otherPartsWith);
    return [...new Set([...found, ...find()])].sort();
  };
  const partsWithout = (rendered: Rendered, selectorOf: (part: string) => string) => {
    const found = partsThat(rendered, () =>
      shown.filter((part) => rendered.container.querySelector(selectorOf(part))),
    );
    return shown.filter((part) => !found.includes(part));
  };
  return {
    parts: {
      says: `renders exactly the reference's parts, ${parts.join(", ")}, each with its stable class`,
      fixture: plain,
      assert: (rendered) => {
        expect(
          partsThat(rendered, () => rendered.parts()),
          "parts",
        ).toEqual(parts);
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
            fixture: fixture({
              vars: (_theme: unknown, _props: unknown, ...context: unknown[]) => ({
                root: { [firstVariable]: context.length === 1 ? "3.25rem" : undefined },
              }),
            }),
            assert: ({ root }) => {
              expect(getComputedStyle(root).getPropertyValue(firstVariable), "vars").toBe(
                "3.25rem",
              );
            },
            pin: "vars: expected",
          },
    attributes: {
      says: `attributes puts data-test-id on each of ${shown.join(", ")}`,
      fixture: fixture({ attributes: onEveryPart((part) => ({ "data-test-id": part })) }),
      assert: (rendered) => {
        expect(
          partsWithout(rendered, (part) => `[data-test-id="${part}"]`),
          "parts without their attributes",
        ).toEqual([]);
      },
      pin: "parts without their attributes: expected [",
    },
    "classes as a function": {
      says: "classes given a function of the theme, the props and the context puts its classes on each part",
      fixture: fixture({
        "data-test": "__test",
        classes: (_theme: unknown, props: Record<string, unknown>, ...context: unknown[]) =>
          onEveryPart((part) =>
            context.length === 1 ? `test-${String(props["data-test"])}-${part}` : "",
          ),
      }),
      assert: (rendered) => {
        expect(
          partsWithout(rendered, (part) => `.test-__test-${part}`),
          "parts without their classes",
        ).toEqual([]);
      },
      pin: "parts without their classes: expected [",
    },
    "styles as a function": {
      says: "styles given a function of the theme, the props and the context puts its declarations on the root",
      fixture: fixture({
        "data-test": salmon,
        styles: (_theme: unknown, props: Record<string, unknown>, ...context: unknown[]) =>
          onEveryPart(() => ({
            "outline-color": context.length === 1 ? String(props["data-test"]) : undefined,
          })),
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
          Object.fromEntries(reference.parts.map((part) => [part, classOf({ part })])),
        );
      },
      pin: "static classes: expected undefined to deeply equal",
    },
    "static varsResolver":
      firstVariable === undefined || reference.varsResolver === false
        ? undefined
        : {
            says: awaitsVarsResolver.has(component)
              ? `${component} has no varsResolver yet, and leaves awaitsVarsResolver when it gets one`
              : `${component}.varsResolver is a function`,
            fixture: plain,
            assert: ({ exports }) => {
              expect(typeof staticOf(exports, component, "varsResolver"), "varsResolver").toBe(
                awaitsVarsResolver.has(component) ? "undefined" : "function",
              );
            },
            pin: "varsResolver: expected 'undefined' to be 'function'",
          },
    "extend and withProps": {
      says: `${component}.extend gives back the entry it is given, and ${component}.withProps gives a component whose unset props are the ones it fixes, the caller's winning`,
      fixture: { ...plain, withProps: { "data-fixed": "fixed" } },
      assert: ({ root, update, exports }) => {
        givesBackItsEntry(exports, component);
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
      says: `a theme's components classes reach each of ${shown.join(", ")} beside the caller's`,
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
      assert: (rendered) => {
        expect(
          partsWithout(rendered, (part) => `.from-the-theme-${part}.from-the-caller-${part}`),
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
      ["mx", 22, inline("margin"), "22px"],
      ["my", 3, block("margin"), "3px"],
      ["mt", 24, ["margin-top"], "24px"],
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
      ["pt", 22, ["padding-top"], "22px"],
      ["pb", 5, ["padding-bottom"], "5px"],
      ["pl", 26, ["padding-left"], "26px"],
      ["pr", 7, ["padding-right"], "7px"],
      ["ps", 18, ["padding-left"], "18px"],
      ["pe", 9, ["padding-right"], "9px"],
      ["pis", 19, ["padding-left"], "19px"],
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
      ["fw", 900, ["font-weight"], "900"],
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

export const fiveBoxes = Array.from({ length: 5 }, () => fixture("Box", { w: 50, h: 10 }));

export const propsWithRoomForFour = { gap: 0, w: 220 };

const canBalance = () => CSS.supports("flex-wrap", "balance");

export function boxesInEachRow(root: HTMLElement): number[] {
  const tops = [...root.children].map((child) => child.getBoundingClientRect().top);
  return [...new Set(tops)].map((top) => tops.filter((each) => each === top).length);
}

export function expectBalancedRows(root: HTMLElement): void {
  expect(computed(root, "flex-wrap"), "flex-wrap").toBe(canBalance() ? "balance" : "wrap");
  expect(root.hasAttribute("wrap"), "wrap attribute").toBe(false);
  expect(boxesInEachRow(root), "boxes in each row").toEqual(canBalance() ? [3, 2] : [4, 1]);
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

export type SystemEntry = Pick<FunctionEntry, "says" | "fixture" | "assert">;

export type Area = `${string}.${string}`;

export function stylePropSystemEntries(fixture: Fixture): Readonly<Record<Area, SystemEntry>> {
  return Object.fromEntries(
    stylePropGroups.map(([group, area, props]): [Area, SystemEntry] => [
      `style-props.${area}`,
      {
        says: `the style props of ${group}, ${props.map(([prop]) => prop).join(", ")}, each change their properties on the root, which take back their values when the prop is taken away`,
        fixture,
        assert: (rendered) => expectStyleProps(rendered, props),
      },
    ]),
  );
}

export function rootEntries<R extends Reference>(
  component: ComponentPath,
  entries: Readonly<Record<Area, SystemEntry>>,
): FunctionEntry<R>[] {
  return Object.entries(entries).map(([area, entry]): FunctionEntry<R> => ({
    ...entry,
    id: contractId(component, area as Area),
    about: "every part",
    status: "holds",
  }));
}

export function stylePropEntries<R extends Reference>(
  component: ComponentPath,
  fixture: Fixture,
): FunctionEntry<R>[] {
  return rootEntries<R>(component, stylePropSystemEntries(fixture));
}

export function givenTo(element: HTMLElement, sharedClass: string) {
  return [
    element.classList.contains(sharedClass),
    element.classList.contains("own"),
    computed(element, "color"),
    computed(element, "outline-color"),
    computed(element, "--spec-given"),
    element.getAttribute("data-given"),
    element.title,
  ];
}

export const still = { style: { transition: "none" } } as const;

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
  "static varsResolver": "holds",
  "extend and withProps": "holds",
  "theme defaults": "holds",
  "theme classes": "holds",
  "theme styles": "holds",
} as const satisfies Record<SharedPromise, "holds" | GapItem>;
