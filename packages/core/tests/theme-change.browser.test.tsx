import { createComponent, type JSX, render } from "@solidjs/web";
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
import type * as Library from "#/src/index.ts";
import { fixtures } from "#/tests/fixtures.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

type Untyped = Component<Record<string, unknown>>;

const exported: [string, unknown][] = Object.entries(library);

const themed = exported.flatMap(([name, value]) =>
  typeof value === "function" && "withProps" in value ? [name] : [],
);

const withParts = themed.filter((name) => "classes" in Object(Reflect.get(library, name)));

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

const showsContent = (name: string): Record<string, unknown> => {
  const props: Record<string, unknown> = Object.hasOwn(fixtures, name)
    ? fixtures[name as keyof typeof fixtures].props
    : {};
  return Object.hasOwn(props, "opened") ? { opened: props.opened } : {};
};

const required = (name: string) => ({ value: "first", label: "Label", ...showsContent(name) });

const accordionItem = library.AccordionItem as unknown as Untyped;

const itemOf = new Map<unknown, Untyped>([
  [library.AccordionControl, accordionItem],
  [library.AccordionPanel, accordionItem],
]);

function standsAlone(component: Untyped, props: Record<string, unknown>): boolean {
  const host = document.createElement("div");
  try {
    render(() => createComponent(component, props), host)();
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
  theme: () => Library.OsechiTheme,
  child: () => Node,
  props: Record<string, unknown> = required(name),
) {
  const component = Reflect.get(library, name) as Untyped;
  const carrier = standsAlone(component, props) ? undefined : carrierOf(name, component);
  const item = itemOf.get(component);
  const member = () =>
    createComponent(component, {
      ...props,
      get children() {
        return child();
      },
    });
  const created = () =>
    item === undefined
      ? member()
      : createComponent(item, {
          value: "first",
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
              get children() {
                return created();
              },
            });
      },
    }),
  );
}

const entry = (name: string, given: object): Library.OsechiTheme =>
  Object({ components: { [name]: given } });

const firstTheme = (name: string) => entry(name, { defaultProps: { "data-themed": "a" } });

const changes: [what: string, to: (name: string) => Library.OsechiTheme][] = [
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

test.for(themed.flatMap((name) => changes.map(([what, to]) => [name, what, to] as const)))(
  "%s keeps its child and every element it rendered when the provider's theme changes %s",
  ([name, , to]) => {
    const [theme, setTheme] = createSignal(firstTheme(name));
    let runs = 0;
    const child = () => {
      runs += 1;
      return document.createElement("i");
    };
    using mounted = mount(name, theme, child);
    flush();
    const before = [...mounted.host.querySelectorAll(":not(style)")];
    const ranBefore = runs;

    setTheme(to(name));
    flush();

    expect(runs, "the child ran again").toBe(ranBefore);
    const after = [...mounted.host.querySelectorAll(":not(style)")];
    expect(after, "as many elements").toHaveLength(before.length);
    expect(
      after.every((element, index) => element === before[index]),
      "each the same node",
    ).toBe(true);
  },
);

test.for(withParts)(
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

test("an OptionalPortal follows a default the provider's theme changes or removes after the first render", () => {
  const [theme, setTheme] = createSignal(
    entry("OptionalPortal", { defaultProps: { withinPortal: false } }),
  );
  using mounted = mount("OptionalPortal", theme, () => document.createElement("i"));
  const inPlace = () => mounted.host.querySelector("i") !== null;
  flush();
  const seen = [inPlace()];
  for (const next of [
    entry("OptionalPortal", { defaultProps: { withinPortal: true } }),
    entry("OptionalPortal", { defaultProps: { withinPortal: false } }),
    {},
  ]) {
    setTheme(next);
    flush();
    seen.push(inPlace());
  }

  expect(seen).toEqual([true, false, true, false]);
});

test("a TextInput keeps its value and focus when the provider's theme changes", async () => {
  const [theme, setTheme] = createSignal<Library.OsechiTheme>({});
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

const settled = async (ms: number) => {
  await new Promise((resolve) => setTimeout(resolve, ms));
  flush();
};

const { Box, OsechiProvider } = library;

test("a Box keeps an input child's text when the theme adds a default", async () => {
  const [theme, setTheme] = createSignal<Library.OsechiTheme>({});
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
  using mounted = rendered(() => {
    const size = createMemo(async () => {
      const at = round();
      await new Promise((resolve) => setTimeout(resolve, 300));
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
  await settled(400);
  const span = mounted.host.querySelector("span");
  expect(span?.textContent).toBe("first");
  labelWaited = false;

  setRound(2);
  flush();
  setLabel("second");
  flush();

  expect(span?.textContent, "the label renders at once").toBe("second");
  expect(labelWaited, "the label never waited").toBe(false);
  await settled(400);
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
