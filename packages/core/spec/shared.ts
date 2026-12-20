import { expect } from "vite-plus/test";
import { testColours } from "#/spec/fixtures.ts";
import {
  type ComponentName,
  type Fixture,
  type FunctionEntry,
  type GapItem,
  linkRoot,
  type Missing,
  type Pinned,
  type Props,
  type Reference,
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
  readonly component: ComponentName;
  readonly reference: R;
  readonly fixture: (props: Props) => Fixture;
  readonly statuses: { readonly [Promise in SharedFor<R>]: "holds" | GapItem };
};

type Shared = Pick<FunctionEntry, "says" | "fixture" | "assert"> & {
  readonly pin: Pinned | Missing;
};

const { salmon, olive } = testColours;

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
        expect(Reflect.get(Object(exports[component]), "classes"), "static classes").toEqual(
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
              expect(
                typeof Reflect.get(Object(exports[component]), "varsResolver"),
                "varsResolver",
              ).toBe("function");
            },
            pin: "varsResolver: expected 'undefined' to be 'function'",
          },
    "extend and withProps": {
      says: `${component}.extend gives back the entry it is given, and ${component}.withProps gives a component whose unset props are the ones it fixes, the caller's winning`,
      fixture: { ...plain, withProps: { "data-fixed": "fixed" } },
      assert: ({ root, update, exports }) => {
        const entry = { defaultProps: {} };
        const extend: unknown = Reflect.get(Object(exports[component]), "extend");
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
        components: { [component]: { defaultProps: { "data-from-theme": "theme" } } },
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
                [component]: { classes: onEveryPart((part) => `from-the-theme-${part}`) },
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
                [component]: {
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
        id: `${suite.component}.${sharedIds[key]}`,
        says: shared.says,
        about: key === "parts" ? "every part" : `shared ${key}`,
        fixture: shared.fixture,
        assert: shared.assert,
        status: status === "holds" ? "holds" : { until: status, fails: shared.pin },
      },
    ];
  });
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
