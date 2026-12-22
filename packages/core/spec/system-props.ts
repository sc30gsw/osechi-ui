import { expect } from "vite-plus/test";
import { computed, testColours } from "#/spec/fixtures.ts";
import type {
  ComponentName,
  ContractId,
  Fixture,
  FunctionEntry,
  Props,
  Reference,
} from "#/spec/format.ts";
import { sharedSuite, type SharedSuite } from "#/spec/shared.ts";

type StyleProp = readonly [
  prop: string,
  value: string | number,
  property: string,
  computed: string,
];

const { salmon, olive } = testColours;

const styleProps = {
  margins: [
    ["m", 1, "margin-top", "1px"],
    ["mx", 2, "margin-left", "2px"],
    ["my", 3, "margin-bottom", "3px"],
    ["mt", 4, "margin-top", "4px"],
    ["mb", 5, "margin-bottom", "5px"],
    ["ml", 6, "margin-left", "6px"],
    ["mr", 7, "margin-right", "7px"],
    ["ms", 8, "margin-left", "8px"],
    ["me", 9, "margin-right", "9px"],
    ["mis", 10, "margin-left", "10px"],
    ["mie", 11, "margin-right", "11px"],
  ],
  paddings: [
    ["p", 1, "padding-top", "1px"],
    ["px", 2, "padding-left", "2px"],
    ["py", 3, "padding-bottom", "3px"],
    ["pt", 4, "padding-top", "4px"],
    ["pb", 5, "padding-bottom", "5px"],
    ["pl", 6, "padding-left", "6px"],
    ["pr", 7, "padding-right", "7px"],
    ["ps", 8, "padding-left", "8px"],
    ["pe", 9, "padding-right", "9px"],
    ["pis", 10, "padding-left", "10px"],
    ["pie", 11, "padding-right", "11px"],
  ],
  colors: [
    ["c", salmon, "color", salmon],
    ["bg", olive, "background-color", olive],
    ["opacity", 0.5, "opacity", "0.5"],
  ],
  fonts: [
    ["ff", "Georgia, serif", "font-family", "Georgia, serif"],
    ["fz", 13, "font-size", "13px"],
    ["fw", 700, "font-weight", "700"],
    ["lts", 3, "letter-spacing", "3px"],
    ["ta", "right", "text-align", "right"],
    ["lh", "21px", "line-height", "21px"],
    ["fs", "italic", "font-style", "italic"],
    ["tt", "uppercase", "text-transform", "uppercase"],
    ["td", "underline", "text-decoration-line", "underline"],
  ],
  sizes: [
    ["w", 111, "width", "111px"],
    ["miw", 12, "min-width", "12px"],
    ["maw", 13, "max-width", "13px"],
    ["h", 114, "height", "114px"],
    ["mih", 15, "min-height", "15px"],
    ["mah", 16, "max-height", "16px"],
  ],
  "borders-and-background": [
    ["bd", `2px solid ${salmon}`, "border-left-width", "2px"],
    ["bdrs", 7, "border-top-left-radius", "7px"],
    ["bgsz", "10px 20px", "background-size", "10px 20px"],
    ["bgp", "30px 40px", "background-position", "30px 40px"],
    ["bgr", "no-repeat", "background-repeat", "no-repeat"],
    ["bga", "fixed", "background-attachment", "fixed"],
  ],
  position: [
    ["pos", "absolute", "position", "absolute"],
    ["top", 1, "top", "1px"],
    ["left", 2, "left", "2px"],
    ["bottom", 3, "bottom", "3px"],
    ["right", 4, "right", "4px"],
    ["inset", 5, "top", "5px"],
    ["display", "flex", "display", "flex"],
    ["flex", "1 1 7px", "flex-basis", "7px"],
  ],
} as const satisfies Readonly<Record<string, readonly StyleProp[]>>;

const breakpointPixels = { xs: 576, sm: 768, md: 992, lg: 1200, xl: 1408 } as const;

const hidden = (root: HTMLElement) => computed(root, "display") === "none";

type SystemEntry = Pick<FunctionEntry, "says" | "fixture" | "assert">;

type Area = `${string}.${string}`;

export type IdOf = (area: Area) => ContractId;

type MemberSuite<R extends Reference> = SharedSuite<R> & {
  readonly id: IdOf;
  readonly control?: string;
};

function settled(root: HTMLElement, property: string): string {
  for (const animation of root.getAnimations()) animation.finish();
  return computed(root, property);
}

function stylePropEntry(plain: Fixture, props: readonly StyleProp[]): SystemEntry {
  return {
    says: `the style props ${props.map(([prop]) => prop).join(", ")} each set their property on the root, which takes back its value when the prop is taken away`,
    fixture: plain,
    assert: ({ root, update }) => {
      for (const [prop, value, property, expected] of props) {
        const baseline = settled(root, property);
        update({ [prop]: value });
        expect(settled(root, property), prop).toBe(expected);
        update({ [prop]: undefined });
        expect(settled(root, property), `${prop} taken away`).toBe(baseline);
      }
    },
  };
}

function breakpointEntry(plain: Fixture, prop: "hiddenFrom" | "visibleFrom"): SystemEntry {
  const hidesAbove = prop === "hiddenFrom";
  return {
    says: `${prop} ${hidesAbove ? "hides the root at and above its breakpoint and shows it" : "shows the root at and above its breakpoint and hides it"} below, for each of xs to xl`,
    fixture: plain,
    assert: async ({ root, update, atWidth }) => {
      for (const [name, width] of Object.entries(breakpointPixels)) {
        update({ [prop]: name });
        await atWidth(width, () => expect(hidden(root), `${name} at ${width}px`).toBe(hidesAbove));
        await atWidth(width - 1, () =>
          expect(hidden(root), `${name} below ${width}px`).toBe(!hidesAbove),
        );
      }
    },
  };
}

function schemeEntry(plain: Fixture, scheme: "light" | "dark"): SystemEntry {
  const [own, other] =
    scheme === "light" ? ["lightHidden", "darkHidden"] : ["darkHidden", "lightHidden"];
  return {
    says: `in the ${scheme} scheme ${own} hides the root, and ${own}={false} and ${other} show it`,
    fixture: { ...plain, provider: { props: { defaultColorScheme: scheme } } },
    assert: ({ root, update }) => {
      update({ [own]: true });
      expect(hidden(root), own).toBe(true);
      update({ [own]: false });
      expect(hidden(root), `${own}={false}`).toBe(false);
      update({ [own]: undefined, [other]: true });
      expect(hidden(root), other).toBe(false);
    },
  };
}

function systemEntries(
  component: ComponentName,
  fixture: (props: Props) => Fixture,
  control: string | undefined,
): Readonly<Record<string, SystemEntry>> {
  const plain = fixture({});
  const takes = control === undefined ? "the root" : `the ${control} inside the root`;
  const controlOf = (root: HTMLElement) =>
    control === undefined ? root : root.querySelector(control);
  let referred: unknown;
  return {
    ...Object.fromEntries(
      Object.entries(styleProps).map(([area, props]) => [
        `style-props.${area}`,
        stylePropEntry(plain, props),
      ]),
    ),
    "visibility.hidden-from": breakpointEntry(plain, "hiddenFrom"),
    "visibility.visible-from": breakpointEntry(plain, "visibleFrom"),
    "visibility.light-hidden": schemeEntry(plain, "light"),
    "visibility.dark-hidden": schemeEntry(plain, "dark"),
    "root.class": {
      says: "class lands on the root beside the class of its part",
      fixture: fixture({ class: "spec-consumer" }),
      assert: ({ root, classOf }) => {
        expect(root.classList.contains("spec-consumer"), "the given class").toBe(true);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      },
    },
    "root.others": {
      says: `an attribute the component does not read, such as data-given or title, and id land on ${takes}`,
      fixture: fixture({ "data-given": "given", title: "Hint", id: "spec-id" }),
      assert: ({ root }) => {
        const taking = controlOf(root);
        expect(taking?.getAttribute("data-given"), "data-given").toBe("given");
        expect(taking?.getAttribute("title"), "title").toBe("Hint");
        expect(taking?.id, "id").toBe("spec-id");
      },
    },
    "root.ref": {
      says: `ref receives ${takes}`,
      fixture: fixture({ ref: (element: unknown) => (referred = element) }),
      assert: ({ root }) => {
        expect(referred, "the element ref receives").toBe(controlOf(root));
      },
    },
    "style.object": {
      says: "style given an object puts its declarations on the root",
      fixture: fixture({ style: { color: salmon } }),
      assert: ({ root }) => {
        expect(computed(root, "color"), "style").toBe(salmon);
      },
    },
    "style.list-of-functions": {
      says: "style given a list of functions calls each with the theme, a later result winning",
      fixture: fixture({
        style: [
          (theme: unknown) => ({
            color: olive,
            "outline-color": theme === undefined ? "" : olive,
          }),
          () => ({ color: salmon }),
        ],
      }),
      assert: ({ root }) => {
        expect(computed(root, "outline-color"), "the first, given the theme").toBe(olive);
        expect(computed(root, "color"), "the later function").toBe(salmon);
      },
    },
    "mod.string": {
      says: 'mod="test" writes data-test on the root',
      fixture: fixture({ mod: "test" }),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-test"), "data-test").toBe(true);
      },
    },
    "mod.record": {
      says: "mod given { test: true, test2: false } writes data-test and no data-test2",
      fixture: fixture({ mod: { test: true, test2: false } }),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-test"), "data-test").toBe(true);
        expect(root.hasAttribute("data-test2"), "data-test2").toBe(false);
      },
    },
    "classes.object": {
      says: "classes given { root } puts that class on the root",
      fixture: fixture({ classes: { root: "test-root" } }),
      assert: ({ root }) => {
        expect(root.classList.contains("test-root"), "classes.root").toBe(true);
      },
    },
    "styles.object": {
      says: "styles given { root } puts its declarations on the root, over the component's look",
      fixture: fixture({ styles: { root: { display: "table", "text-align": "end" } } }),
      assert: ({ root }) => {
        expect(computed(root, "display"), "styles.root over the look").toBe("table");
        expect(computed(root, "text-align"), "styles.root").toBe("end");
      },
    },
    "vars.given": {
      says: "vars given a function puts the custom properties it returns for the root on the root",
      fixture: fixture({ vars: () => ({ root: { "--spec-given": "3px" } }) }),
      assert: ({ root }) => {
        expect(computed(root, "--spec-given"), "vars").toBe("3px");
      },
    },
    "theme.styles-function": {
      says: "a theme's components styles given a function of the theme and the props puts its declarations on the root",
      fixture: {
        ...fixture({ "data-test": salmon }),
        provider: {
          unbuilt: {
            theme: {
              components: {
                [component]: {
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
    "unstyled.look": {
      says: "unstyled takes every class of the library's look off every part, leaving their stable classes and the classes that set a variable, and unstyled={false} brings the look back",
      fixture: fixture({ unstyled: true }),
      assert: ({ parts, all, update }) => {
        const looked = () =>
          parts()
            .flatMap((part) => all({ part }))
            .flatMap((element) => [...element.classList])
            .filter((name) => !name.startsWith("osechi-") && !name.startsWith("sx-"));
        expect(parts(), "the parts").toContain("root");
        expect(looked(), "classes of the look").toEqual([]);
        update({ unstyled: false });
        expect(looked(), "classes of the look").not.toEqual([]);
      },
    },
  };
}

const givesAnAttribute: ReadonlySet<string> = new Set([
  "shared extend and withProps",
  "shared theme defaults",
]);

function onTheControl(
  assert: FunctionEntry["assert"],
  control: string | undefined,
): FunctionEntry["assert"] {
  if (control === undefined) return assert;
  return (rendered) => {
    const root = rendered.root.querySelector<HTMLElement>(control);
    if (root === null) throw new Error(`The root holds no ${control}.`);
    return assert({ ...rendered, root });
  };
}

function areaOf(text: string): Area {
  const [area, ...name] = text.split(".");
  return `${area}.${name.join(".")}`;
}

export type MemberEntry = Omit<FunctionEntry, "about" | "id"> & {
  readonly about: "every part";
  readonly id: ContractId;
};

export function named(component: ComponentName, entry: MemberEntry): MemberEntry {
  return { ...entry, says: `${component}: ${entry.says}` };
}

export function memberSuite<const R extends Reference>({
  id,
  control,
  ...suite
}: MemberSuite<R>): MemberEntry[] {
  const { component, fixture } = suite;
  const shared = sharedSuite(suite).map(({ id: sharedId, about, ...entry }) => ({
    ...entry,
    ...(givesAnAttribute.has(about) ? { assert: onTheControl(entry.assert, control) } : {}),
    about: "every part" as const,
    id: id(areaOf(String(sharedId).slice(component.length + 1))),
  }));
  const system = Object.entries(systemEntries(component, fixture, control)).map(
    ([area, entry]) => ({
      ...entry,
      about: "every part" as const,
      id: id(areaOf(area)),
      status: "holds" as const,
    }),
  );
  return [...shared, ...system].map((entry) => named(component, entry));
}
