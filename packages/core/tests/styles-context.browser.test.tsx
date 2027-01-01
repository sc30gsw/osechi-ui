import { type JSX, render } from "@solidjs/web";
import { createSignal, flush, For } from "solid-js";
import { expect, onTestFinished, test, vi } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { neededToRender } from "#/tests/fixtures.ts";

const library = (await import("#/dist/index.js")) as typeof Library;
const {
  Button,
  Combobox,
  FloatingIndicator,
  Group,
  Input,
  OsechiProvider,
  Pill,
  PillGroup,
  PillsInput,
  PinInput,
} = library;

type Contexts = Readonly<Record<"classes" | "styles" | "vars", unknown>>;

function mounted(children: () => JSX.Element): HTMLElement {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(children, host);
  flush();
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  return host;
}

const written = (context: unknown): string => JSON.stringify(context) ?? "nothing";

const telling = (part: string) => ({
  classes: (_theme: unknown, _props: unknown, context: unknown) => ({
    [part]: `context:${encodeURIComponent(written(context))}`,
  }),
  styles: (_theme: unknown, _props: unknown, context: unknown) => ({
    [part]: { "--by-styles": written(context) },
  }),
  vars: (_theme: unknown, _props: unknown, context: unknown) => ({
    [part]: { "--by-vars": written(context) },
  }),
});

function toldOn(host: HTMLElement): Contexts {
  const element = host.querySelector<HTMLElement>('[class*="context:"]');
  if (element === null) throw new Error("no part has the class that tells its context");
  const read = (text: string | undefined): unknown =>
    text === undefined || text === "nothing" ? undefined : JSON.parse(text);
  const ofTheClass = [...element.classList].find((name) => name.startsWith("context:"));
  return {
    classes: read(ofTheClass && decodeURIComponent(ofTheClass.slice("context:".length))),
    styles: read(element.style.getPropertyValue("--by-styles")),
    vars: read(element.style.getPropertyValue("--by-vars")),
  };
}

const everywhere = (context: unknown): Contexts => ({
  classes: context,
  styles: context,
  vars: context,
});

const childWidth = (children: number) => {
  const gap = "var(--group-gap, var(--osechi-spacing-md))";
  return { childWidth: `calc((100% + ${gap}) / ${children} - ${gap})` };
};

test("a component that works out nothing for its functions gives them undefined", () => {
  expect(toldOn(mounted(() => <Button {...telling("root")}>Save</Button>))).toEqual(
    everywhere(undefined),
  );
});

test("a Group tells its functions the width of a child, without grow too, and tells the new one when a child comes", () => {
  const [names, setNames] = createSignal(["one", "two"]);
  const host = mounted(() => (
    <Group {...telling("root")}>
      <For each={names()}>{(name) => <span>{name}</span>}</For>
    </Group>
  ));
  expect(toldOn(host)).toEqual(everywhere(childWidth(2)));
  setNames(["one", "two", "three"]);
  flush();
  expect(toldOn(host)).toEqual(everywhere(childWidth(3)));
});

test("a Pill and a Pill.Group tell their functions the size they take and whether they are inside a PillsInput", () => {
  const cases: readonly (readonly [() => JSX.Element, unknown])[] = [
    [() => <Pill {...telling("root")}>A</Pill>, { withinInput: false }],
    [
      () => (
        <PillGroup size="lg">
          <Pill {...telling("root")}>A</Pill>
        </PillGroup>
      ),
      { size: "lg", withinInput: false },
    ],
    [
      () => (
        <PillsInput size="xl">
          <PillGroup size="xs" {...telling("root")}>
            <Pill>A</Pill>
          </PillGroup>
        </PillsInput>
      ),
      { size: "xl", withinInput: true },
    ],
    [
      () => (
        <PillsInput size="xl">
          <PillGroup>
            <Pill {...telling("root")}>A</Pill>
          </PillGroup>
        </PillsInput>
      ),
      { size: "xl", withinInput: true },
    ],
  ];
  for (const [children, context] of cases) {
    expect(toldOn(mounted(children))).toEqual(everywhere(context));
  }
});

test("a FloatingIndicator tells its functions whether the user asked for less motion", () => {
  for (const shouldReduceMotion of [false, true]) {
    const asked = window.matchMedia.bind(window);
    const spy = vi.spyOn(window, "matchMedia").mockImplementation((query) => {
      const list = asked(query);
      if (query.includes("prefers-reduced-motion")) {
        Object.defineProperty(list, "matches", { value: shouldReduceMotion });
      }
      return list;
    });
    const [parent, target] = [document.createElement("div"), document.createElement("div")];
    parent.append(target);
    document.body.append(parent);
    onTestFinished(() => parent.remove());
    const host = mounted(() => (
      <FloatingIndicator parent={parent} target={target} {...telling("root")} />
    ));
    expect(toldOn(host)).toEqual(everywhere({ shouldReduceMotion }));
    spy.mockRestore();
  }
});

test("an Input tells its functions whether text of its Input.Wrapper lies above and below it, and follows the wrapper", () => {
  const [error, setError] = createSignal<string>();
  const [order, setOrder] = createSignal<Library.InputWrapperProps["inputWrapperOrder"]>();
  const host = mounted(() => (
    <Input.Wrapper label="Name" description="In full" error={error()} inputWrapperOrder={order()}>
      <Input {...telling("input")} />
    </Input.Wrapper>
  ));
  expect(toldOn(host)).toEqual(everywhere({ offsetTop: true, offsetBottom: false }));
  setError("Too short");
  flush();
  expect(toldOn(host)).toEqual(everywhere({ offsetTop: true, offsetBottom: true }));
  setOrder(["label", "input", "description"]);
  flush();
  expect(toldOn(host)).toEqual(everywhere({ offsetTop: false, offsetBottom: true }));
});

test("an Input with no Input.Wrapper has no offsets to tell", () => {
  expect(toldOn(mounted(() => <Input {...telling("input")} />))).toEqual(everywhere({}));
});

test("every cell of a PinInput and the search field of a Combobox tell the context of their Input", () => {
  const cells = mounted(() => (
    <Input.Wrapper label="Code" description="From the mail">
      <PinInput length={3} {...telling("input")} />
    </Input.Wrapper>
  )).querySelectorAll<HTMLElement>('[class*="context:"]');
  expect(cells.length).toBe(3);
  for (const cell of cells) {
    expect(cell.style.getPropertyValue("--by-styles")).toBe(
      written({ offsetTop: true, offsetBottom: false }),
    );
  }

  const search = mounted(() => (
    <Input.Wrapper label="Fruit" description="In season">
      <Combobox {...telling("search")}>
        <Combobox.Search />
      </Combobox>
    </Input.Wrapper>
  ));
  expect(toldOn(search)).toEqual(everywhere({ offsetTop: true, offsetBottom: false }));
});

type Drawn = ((props: Record<string, unknown>) => JSX.Element) & {
  readonly classes: Readonly<Record<string, string>>;
};

const labelledInputParts = ["input", "label", "description", "error", "success", "section"];

const isALabelledInput = (exported: unknown): exported is Drawn =>
  typeof exported === "function" &&
  "classes" in exported &&
  labelledInputParts.every((part) => part in Object(exported.classes));

const fields = Object.entries(library).flatMap(([name, exported]) =>
  isALabelledInput(exported) ? [{ name, Drawn: exported }] : [],
);

test("the library has fields that draw an Input with its label", () => {
  expect(fields).not.toEqual([]);
});

for (const { name, Drawn } of fields) {
  test(`a function given to ${name} receives the context of the Input it draws, and undefined for its label`, () => {
    const given = {
      ...neededToRender(name),
      label: "Name",
      description: "In full",
      success: "Fine",
    };
    expect(toldOn(mounted(() => <Drawn {...given} {...telling("input")} />))).toEqual(
      everywhere({ offsetTop: true, offsetBottom: true }),
    );
    expect(toldOn(mounted(() => <Drawn {...given} {...telling("label")} />))).toEqual(
      everywhere(undefined),
    );
  });

  test(`a theme's function for ${name} receives the same context as one given to it`, () => {
    const components = { [name]: telling("input") };
    const host = mounted(() => (
      <OsechiProvider theme={{ components }}>
        <Drawn {...neededToRender(name)} description="In full" />
      </OsechiProvider>
    ));
    expect(toldOn(host)).toEqual(everywhere({ offsetTop: true, offsetBottom: false }));
  });
}

test("the entry that extend gives a theme and the functions that withProps fixes receive the context", () => {
  const themed = "Pill";
  const extended = mounted(() => (
    <OsechiProvider theme={{ components: { [themed]: Pill.extend(telling("root")) } }}>
      <Pill size="lg">A</Pill>
    </OsechiProvider>
  ));
  expect(toldOn(extended)).toEqual(everywhere({ size: "lg", withinInput: false }));

  const Told = Pill.withProps({ ...telling("root"), size: "xs" });
  expect(toldOn(mounted(() => <Told>A</Told>))).toEqual(
    everywhere({ size: "xs", withinInput: false }),
  );
});
