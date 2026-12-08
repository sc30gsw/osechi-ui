import { createComponent, render } from "@solidjs/web";
import { type Component, createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

type Untyped = Component<Record<string, unknown>>;

const exported: [string, unknown][] = Object.entries(library);

const themed = exported.flatMap(([name, value]) =>
  typeof value === "function" && "withProps" in value ? [name] : [],
);

function carrierOf(component: unknown): Untyped | undefined {
  const found = exported.find(
    ([, value]) =>
      typeof value === "function" && Object.values(value).some((member) => member === component),
  );
  return found?.[1] as Untyped | undefined;
}

const required = { value: "first", label: "Label" };

function mount(
  name: string,
  theme: () => Library.SolixTheme,
  child: () => Node,
  props: object = required,
) {
  const component = Reflect.get(library, name) as Untyped;
  const carrier = carrierOf(component);
  const host = document.createElement("div");
  document.body.append(host);
  const created = () =>
    createComponent(component, {
      ...props,
      get children() {
        return child();
      },
    });
  const dispose = render(
    () =>
      createComponent(library.SolixProvider, {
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
    host,
  );
  return {
    host,
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

const entry = (name: string, given: object): Library.SolixTheme =>
  Object({ components: { [name]: given } });

const changes: [what: string, to: (name: string) => Library.SolixTheme][] = [
  ["to only a primaryColor", () => ({ primaryColor: "grape" })],
  [
    "its components entry to classes alone",
    (name) => entry(name, { classes: { root: "changed" } }),
  ],
  ["a default's value", (name) => entry(name, { defaultProps: { "data-themed": "b" } })],
  [
    "by adding a default",
    (name) => entry(name, { defaultProps: { "data-themed": "a", "data-added": "c" } }),
  ],
];

test.for(themed.flatMap((name) => changes.map(([what, to]) => [name, what, to] as const)))(
  "%s keeps its child and every element it rendered when the provider's theme changes %s",
  ([name, , to]) => {
    const [theme, setTheme] = createSignal(entry(name, { defaultProps: { "data-themed": "a" } }));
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

test("a TextInput keeps its value and focus when the provider's theme changes", async () => {
  const [theme, setTheme] = createSignal<Library.SolixTheme>({});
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
