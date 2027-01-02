import { createComponent, type JSX, render, spread } from "@solidjs/web";
import {
  type Component,
  createEffect,
  createMemo,
  createRoot,
  createSignal,
  createStore,
  flush,
  isPending,
  Loading,
} from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { heldOpen } from "#/spec/combobox-reference.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { fixtures, neededToRender } from "#/tests/fixtures.ts";
import { framesDrawn } from "#/tests/moments.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";

const library = await builtLibraries<LibraryExports>();

type Untyped = Component<Record<string, unknown>>;

const exported: [string, unknown][] = Object.entries(library);

const themed = exported.flatMap(([name, value]) =>
  typeof value === "function" && "withProps" in value ? [name] : [],
);

function carrierOf(name: string, component: unknown): Untyped | undefined {
  const given = Object.hasOwn(fixtures, name)
    ? fixtures[name as keyof typeof fixtures].carrier
    : undefined;
  if (given !== undefined) return library[given] as unknown as Untyped;
  const found = exported.find(
    ([, value]) =>
      typeof value === "function" && Object.values(value).some((member) => member === component),
  );
  return found?.[1] as Untyped | undefined;
}

function carrierPropsOf(name: string): Readonly<Record<string, unknown>> {
  if (!Object.hasOwn(fixtures, name)) return {};
  return fixtures[name as keyof typeof fixtures].carrierProps ?? {};
}

const takesAFunction = (name: string) =>
  name === "CopyButton" ||
  name === "DownloadTrigger" ||
  name === "FileButton" ||
  name === "Transition";

const takesText = (name: string) => name === "Highlight";
const holdsAList = (name: string) =>
  name === "CheckboxGroup" || name === "MultiSelect" || name === "SwitchGroup";

const required = (name: string) => ({
  value: "first",
  label: "Label",
  ...(holdsAList(name) ? { value: ["first"] } : {}),
  ...(name === "Transition" ? { mounted: true } : {}),
  ...(takesAFunction(name) ? { children: () => null } : {}),
  ...(takesText(name) ? { children: "" } : {}),
  ...neededToRender(name),
});

function aroundOf(name: string) {
  if (!Object.hasOwn(fixtures, name)) return undefined;
  const { within, withinProps } = fixtures[name as keyof typeof fixtures];
  if (within === undefined) return undefined;
  const held: Readonly<
    Record<string, { readonly props: Readonly<Record<string, unknown>> } | undefined>
  > = fixtures;
  return {
    component: library[within] as unknown as Untyped,
    props: withinProps ?? held[within]?.props ?? {},
  };
}

function standsAlone(component: Untyped, props: Record<string, unknown>): boolean {
  const host = document.createElement("div");
  try {
    const child = document.createElement("span");
    render(() => createComponent(component, { children: child, ...props }), host)();
    return true;
  } catch {
    return false;
  }
}

function rendered(element: () => JSX.Element) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(element, host);
  return {
    host,
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

function mount(
  name: string,
  theme: () => OsechiTheme,
  child: () => Node,
  props: Record<string, unknown> = required(name),
) {
  const component = Reflect.get(library, name) as Untyped;
  const carrier = standsAlone(component, props) ? undefined : carrierOf(name, component);
  const around = aroundOf(name);
  const member = () =>
    createComponent(component, {
      ...props,
      get children() {
        if (takesAFunction(name)) return child;
        return takesText(name) ? child().textContent : child();
      },
    });
  const created = () =>
    around === undefined
      ? member()
      : createComponent(around.component, {
          ...around.props,
          get children() {
            return member();
          },
        });
  return rendered(() =>
    createComponent(library.OsechiProvider, {
      get theme() {
        return theme();
      },
      get children() {
        return carrier === undefined
          ? created()
          : createComponent(carrier, {
              ...carrierPropsOf(name),
              get children() {
                return created();
              },
            });
      },
    }),
  );
}

const entry = (name: string, given: object): OsechiTheme =>
  Object({ components: { [name]: given } });

const firstTheme = (name: string) => entry(name, { defaultProps: { "data-themed": "a" } });

const changes: [what: string, to: (name: string) => OsechiTheme][] = [
  ["its primaryColor alone", (name) => ({ ...firstTheme(name), primaryColor: "grape" })],
  [
    "its components entry's classes alone",
    (name) => entry(name, { defaultProps: { "data-themed": "a" }, classes: { root: "changed" } }),
  ],
  ["a default's value", (name) => entry(name, { defaultProps: { "data-themed": "b" } })],
  [
    "a default the theme adds",
    (name) => entry(name, { defaultProps: { "data-themed": "a", "data-added": "c" } }),
  ],
  ["a default the theme removes", (name) => entry(name, { defaultProps: {} })],
];

const writesOnlyText: readonly string[] = ["FileSize"];

const holdsAnElement = themed.filter((name) => !writesOnlyText.includes(name));

test.for(holdsAnElement.flatMap((name) => changes.map(([what, to]) => [name, what, to] as const)))(
  "%s keeps its child and every element it rendered when the provider's theme changes %s",
  ([name, , to]) => {
    const [theme, setTheme] = createSignal(firstTheme(name));
    let runs = 0;
    const child = () => {
      runs += 1;
      return Object.assign(document.createElement("i"), { textContent: "Child" });
    };
    const standing = new Set(document.body.querySelectorAll("*"));
    const added = () =>
      [...document.body.querySelectorAll(":not(style)")].filter(
        (element) => !standing.has(element),
      );
    using mounted = mount(name, theme, child);
    flush();
    const before = added().filter((element) => element !== mounted.host);
    const ranBefore = runs;
    expect(before.length + ranBefore, "what it rendered").toBeGreaterThan(0);

    setTheme(to(name));
    flush();

    expect(runs, "the child ran again").toBe(ranBefore);
    const after = added().filter((element) => element !== mounted.host);
    expect(after, "as many elements").toHaveLength(before.length);
    expect(
      after.every((element, index) => element === before[index]),
      "each the same node",
    ).toBe(true);
  },
);

type Followed = {
  readonly prop: string;
  readonly unset: boolean;
  readonly themed?: (on: boolean) => unknown;
  readonly given?: Record<string, unknown>;
  readonly shows: (child: Element | null, host: Element) => boolean;
};

type WithoutParts = {
  [Name in keyof LibraryExports]: LibraryExports[Name] extends { readonly withProps: unknown }
    ? LibraryExports[Name] extends (props: infer Props) => unknown
      ? "classes" | "mod" extends keyof Props
        ? never
        : Name
      : never
    : never;
}[keyof LibraryExports];

const followedInTheirOwnTest = ["HoverCardGroup", "MenubarMenu", "TooltipGroup"] as const;

const isFollowedInItsOwnTest = (name: string) =>
  followedInTheirOwnTest.some((each) => each === name);

const followed: {
  readonly [Name in Exclude<WithoutParts, (typeof followedInTheirOwnTest)[number]>]: Followed;
} = {
  Combobox: {
    prop: "withOverlay",
    unset: false,
    given: { store: heldOpen },
    shows: () => document.querySelector(`.${library.Popover.classes.overlay}`) !== null,
  },
  ComboboxDropdownTarget: {
    prop: "data-given",
    unset: false,
    shows: (child) => child?.hasAttribute("data-given") === true,
  },
  ComboboxEventsTarget: {
    prop: "withExpandedAttribute",
    unset: true,
    shows: (child) => child?.hasAttribute("aria-expanded") === true,
  },
  ComboboxPopover: {
    prop: "aria-label",
    unset: false,
    themed: (on) => (on ? "Fruit" : undefined),
    given: { defaultDropdownOpened: true, data: ["Apple"] },
    shows: () => document.querySelector('[role="listbox"][aria-label="Fruit"]') !== null,
  },
  ComboboxPopoverTarget: {
    prop: "data-given",
    unset: false,
    shows: (child) => child?.hasAttribute("data-given") === true,
  },
  ComboboxTarget: {
    prop: "withExpandedAttribute",
    unset: true,
    shows: (child) => child?.hasAttribute("aria-expanded") === true,
  },
  CopyButton: {
    prop: "data-given",
    unset: false,
    shows: (child) => child?.hasAttribute("data-given") === true,
  },
  DownloadTrigger: {
    prop: "data-given",
    unset: false,
    shows: (child) => child?.hasAttribute("data-given") === true,
  },
  FileButton: {
    prop: "data-given",
    unset: false,
    shows: (child) => child?.hasAttribute("data-given") === true,
  },
  FileSize: {
    prop: "unitSystem",
    unset: false,
    themed: (on) => (on ? "binary" : "decimal"),
    given: { value: 1024, locale: "en-US" },
    shows: (_, host) => host.textContent === "1 KiB",
  },
  FocusTrap: {
    prop: "active",
    unset: true,
    shows: (child) => child !== null && child.contains(document.activeElement),
  },
  HoverCard: {
    prop: "withOverlay",
    unset: false,
    given: { initiallyOpened: true, transitionProps: { duration: 0 } },
    shows: () => document.querySelector(`.${library.HoverCard.classes.overlay}`) !== null,
  },
  HoverCardTarget: {
    prop: "data-given",
    unset: false,
    shows: (child) => child?.hasAttribute("data-given") === true,
  },
  Menu: {
    prop: "withOverlay",
    unset: false,
    given: { opened: true, transitionProps: { duration: 0 } },
    shows: () => document.querySelector(`.${library.Menu.classes.overlay}`) !== null,
  },
  MenuTarget: {
    prop: "data-given",
    unset: false,
    shows: (child) => child?.hasAttribute("data-given") === true,
  },
  OptionalPortal: {
    prop: "withinPortal",
    unset: true,
    shows: (child, host) => !host.contains(child),
  },
  Popover: {
    prop: "withOverlay",
    unset: false,
    given: { opened: true, transitionProps: { duration: 0 } },
    shows: () => document.querySelector(`.${library.Popover.classes.overlay}`) !== null,
  },
  PopoverContextMenu: {
    prop: "disabled",
    unset: false,
    shows: (child) => child instanceof HTMLElement && child.style.length === 0,
  },
  PopoverTarget: {
    prop: "popupType",
    unset: false,
    shows: (child) => child?.getAttribute("aria-haspopup") === "true",
  },
  Portal: {
    prop: "reuseTargetNode",
    unset: true,
    shows: (child) => Boolean(child?.closest("[data-osechi-shared-portal-node]")),
  },
  Transition: {
    prop: "keepMounted",
    unset: false,
    given: { mounted: false },
    shows: (child) => child !== null,
  },
};

test.for(themed.filter((name) => !Object.hasOwn(followed, name) && !isFollowedInItsOwnTest(name)))(
  "%s writes a default the provider's theme adds or changes after the first render, and drops one it removes",
  (name) => {
    const [theme, setTheme] = createSignal(firstTheme(name));
    using _ = mount(name, theme, () => document.createElement("i"));
    const written = () =>
      ["data-themed", "data-added"].map((key) =>
        document.querySelector(`[${key}]`)?.getAttribute(key),
      );
    flush();
    const seen = [written()];
    setTheme(entry(name, { defaultProps: { "data-themed": "b", "data-added": "c" } }));
    flush();
    seen.push(written());
    setTheme({});
    flush();
    seen.push(written());

    expect(seen).toEqual([
      ["a", undefined],
      ["b", "c"],
      [undefined, undefined],
    ]);
  },
);

test.for(Object.entries(followed))(
  "%s follows a default the provider's theme changes or removes after the first render",
  async ([name, { prop, unset, themed: valueOf, given, shows }]) => {
    const defaultOf = (on: boolean) =>
      entry(name, { defaultProps: { [prop]: valueOf?.(on) ?? on } });
    const [theme, setTheme] = createSignal(defaultOf(!unset));
    const child = (payload?: { readonly "data-given"?: boolean }) => {
      const made = document.createElement("p");
      made.dataset.followed = "";
      spread(made, {
        get "data-given"() {
          return payload?.["data-given"];
        },
      });
      made.ariaLabel = "Followed";
      made.append(Object.assign(document.createElement("button"), { textContent: "Child" }));
      return made;
    };
    using mounted = mount(name, theme, child, given);
    const seen: boolean[] = [];
    const see = async () => {
      flush();
      await new Promise((resolve) => setTimeout(resolve));
      seen.push(shows(document.querySelector("[data-followed]"), mounted.host));
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    };
    await see();
    for (const next of [defaultOf(unset), defaultOf(!unset), {}]) {
      setTheme(next);
      await see();
    }

    expect(seen).toEqual([!unset, unset, !unset, unset]);
  },
);

test("a TextInput keeps its value and focus when the provider's theme changes", async () => {
  const [theme, setTheme] = createSignal<OsechiTheme>({});
  using mounted = mount("TextInput", theme, () => document.createElement("i"), {});
  const input = mounted.host.querySelector("input") as HTMLInputElement;
  await userEvent.type(input, "typed");

  setTheme({ primaryColor: "grape" });
  flush();
  setTheme(entry("TextInput", { defaultProps: { placeholder: "Name" } }));
  flush();

  expect(mounted.host.querySelector("input"), "the same input").toBe(input);
  expect(input.value).toBe("typed");
  expect(document.activeElement).toBe(input);
  expect(input.placeholder, "the theme's default").toBe("Name");
});

test("a default the theme changes reaches the component and keeps its child", () => {
  const [theme, setTheme] = createSignal(entry("Button", { defaultProps: { variant: "light" } }));
  let runs = 0;
  using mounted = mount("Button", theme, () => {
    runs += 1;
    return document.createElement("i");
  });
  const button = mounted.host.querySelector("button") as HTMLButtonElement;
  expect(button.dataset.variant).toBe("light");

  setTheme(entry("Button", { defaultProps: { variant: "outline" } }));
  flush();

  expect(button.dataset.variant).toBe("outline");
  expect(runs).toBe(1);
});

const { Box, OsechiProvider } = library;

test("a Box keeps an input child's text when the theme adds a default", async () => {
  const [theme, setTheme] = createSignal<OsechiTheme>({});
  using mounted = rendered(() => (
    <OsechiProvider theme={theme()}>
      <Box>
        <input />
      </Box>
    </OsechiProvider>
  ));
  const input = mounted.host.querySelector("input") as HTMLInputElement;
  await userEvent.type(input, "typed");

  setTheme(entry("Box", { defaultProps: { "data-added": "c" } }));
  flush();

  expect(mounted.host.querySelector("input"), "the same input").toBe(input);
  expect(input.value).toBe("typed");
  expect(mounted.host.querySelector("[data-added]")?.getAttribute("data-added")).toBe("c");
});

test("a prop the theme defaults that waits holds back no other prop", async () => {
  const [round, setRound] = createSignal(1);
  const [label, setLabel] = createSignal("first");
  let labelWaited = false;
  const Probe = (props: { label: string }) => {
    createEffect(
      () => isPending(() => props.label),
      (pending) => {
        labelWaited ||= pending;
      },
    );
    return <span>{props.label}</span>;
  };
  const loads: (() => void)[] = [];
  using mounted = rendered(() => {
    const size = createMemo(async () => {
      const at = round();
      await new Promise<void>((resolve) => loads.push(resolve));
      return `size-${at}`;
    });
    return (
      <OsechiProvider theme={entry("Box", { defaultProps: { size: "lg" } })}>
        <Loading fallback="Waiting">
          <Box component={Probe} size={size()} label={label()} />
        </Loading>
      </OsechiProvider>
    );
  });
  loads.shift()?.();
  await expect.poll(() => mounted.host.querySelector("span")?.textContent).toBe("first");
  const span = mounted.host.querySelector("span");
  labelWaited = false;

  setRound(2);
  flush();
  setLabel("second");
  flush();

  expect(span?.textContent, "the label renders at once").toBe("second");
  expect(loads, "the size still loads").toHaveLength(1);
  loads.shift()?.();
  await framesDrawn();
  expect(labelWaited, "the label never waited").toBe(false);
});

const orders = ["the store reads it first", "the theme takes it first"] as const;

test.for(orders)(
  "an object a theme's default style shares with a store renders and keeps the store reactive when %s",
  (order) => {
    const shared = { color: "rgb(255, 0, 0)" };
    const [store, setStore] = createStore({ look: shared });
    const seen: string[] = [];
    const watch = () =>
      createRoot((dispose) => {
        createEffect(
          () => store.look.color,
          (color) => {
            seen.push(color);
          },
        );
        return dispose;
      });
    const themed = () =>
      rendered(() => (
        <OsechiProvider theme={entry("Box", { defaultProps: { style: shared } })}>
          <Box>Styled</Box>
        </OsechiProvider>
      ));

    const stopWatching = order === orders[0] ? watch() : undefined;
    using mounted = themed();
    const stop = stopWatching ?? watch();
    flush();
    const styled = mounted.host.querySelector("div")?.style.color;
    setStore((draft) => {
      draft.look.color = "rgb(0, 0, 255)";
    });
    flush();
    stop();

    expect(styled).toBe("rgb(255, 0, 0)");
    expect(seen).toEqual(["rgb(255, 0, 0)", "rgb(0, 0, 255)"]);
  },
);
