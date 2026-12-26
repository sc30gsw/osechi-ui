import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, Loading } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { library, shown } from "#/tests/popover-pages.tsx";

const {
  Accordion,
  Checkbox,
  Input,
  InputBase,
  NativeSelect,
  PinInput,
  Tabs,
  Textarea,
  TextInput,
  Toggle,
} = library;

type DefaultsOf<Props> = Props extends unknown ? Extract<keyof Props, `default${string}`> : never;

type ExportWithADefault = {
  [Name in keyof typeof Library]: (typeof Library)[Name] extends (props: infer Props) => unknown
    ? [DefaultsOf<Props>] extends [never]
      ? never
      : Name
    : never;
}[keyof typeof Library];

type NotPressed = "ColorSchemeScript" | "OsechiProvider" | "createTheme";
type OpensOnceALoadEnds = "Popover";
type ValueHolder = Exclude<ExportWithADefault, NotPressed | OpensOnceALoadEnds>;

type Held<Value> = {
  readonly given: () => Value | undefined;
  readonly changed: (to: Value) => void;
};

type Case = {
  readonly view: (controlled: boolean, ask: () => void) => JSX.Element;
  readonly act: (target: HTMLElement) => void;
  readonly state: (target: HTMLElement) => unknown;
};

function holding<Value>(first: Value, view: (held: Held<Value>) => JSX.Element): Case["view"] {
  return (controlled, ask) => {
    const [value, setValue] = createSignal<{ readonly now: Value }>({ now: first });
    return view({
      given: () => (controlled ? value().now : undefined),
      changed: (now) => {
        setValue({ now });
        ask();
      },
    });
  };
}

const press = (target: HTMLElement) => target.click();
const attribute = (name: string) => (target: HTMLElement) => target.getAttribute(name);
const valueOf = (target: HTMLElement) => (target as HTMLInputElement).value;

const typed = (view: (held: Held<string>) => JSX.Element): Case => ({
  view: holding<string>("", view),
  act: (target) => {
    (target as HTMLInputElement).value = "a";
    target.dispatchEvent(new InputEvent("input", { bubbles: true }));
  },
  state: valueOf,
});

const accordionOf = (view: Case["view"]): Case => ({
  view,
  act: press,
  state: attribute("aria-expanded"),
});

const item = () => (
  <Accordion.Item value="a">
    <Accordion.Control data-testid="target">A</Accordion.Control>
    <Accordion.Panel>Panel</Accordion.Panel>
  </Accordion.Item>
);

const cases: Readonly<Record<ValueHolder, Readonly<Record<string, Case>>>> = {
  Accordion: {
    "one item": accordionOf(
      holding<string | null>(null, ({ given, changed }) => (
        <Accordion value={given()} onChange={changed}>
          {item()}
        </Accordion>
      )),
    ),
    "with multiple": accordionOf(
      holding<string[]>([], ({ given, changed }) => (
        <Accordion multiple value={given()} onChange={changed}>
          {item()}
        </Accordion>
      )),
    ),
  },
  Checkbox: {
    alone: {
      view: holding(false, ({ given, changed }) => (
        <Checkbox
          checked={given()}
          data-testid="target"
          label="Checkbox"
          onChange={(event) => changed(event.currentTarget.checked)}
        />
      )),
      act: press,
      state: (target) => (target as HTMLInputElement).checked,
    },
  },
  CheckboxCard: {
    alone: {
      view: holding(false, ({ given, changed }) => (
        <Checkbox.Card checked={given()} data-testid="target" onChange={changed}>
          Card
        </Checkbox.Card>
      )),
      act: press,
      state: attribute("aria-checked"),
    },
  },
  CheckboxGroup: {
    "of cards": {
      view: holding<string[]>([], ({ given, changed }) => (
        <Checkbox.Group value={given()} onChange={changed}>
          <Checkbox.Card data-testid="target" value="a">
            Card
          </Checkbox.Card>
        </Checkbox.Group>
      )),
      act: press,
      state: attribute("aria-checked"),
    },
  },
  Input: {
    alone: typed(({ given, changed }) => (
      <Input
        aria-label="Input"
        data-testid="target"
        value={given()}
        onInput={(event) => changed(event.currentTarget.value)}
      />
    )),
  },
  InputBase: {
    alone: typed(({ given, changed }) => (
      <InputBase
        aria-label="InputBase"
        data-testid="target"
        value={given()}
        onInput={(event) => changed(event.currentTarget.value)}
      />
    )),
  },
  NativeSelect: {
    alone: {
      view: holding("a", ({ given, changed }) => (
        <NativeSelect
          aria-label="NativeSelect"
          data={["a", "b"]}
          data-testid="target"
          value={given()}
          onChange={(event) => changed(event.currentTarget.value)}
        />
      )),
      act: (target) => {
        (target as HTMLSelectElement).value = "b";
        target.dispatchEvent(new Event("change", { bubbles: true }));
      },
      state: valueOf,
    },
  },
  PinInput: {
    alone: {
      view: holding("", ({ given, changed }) => (
        <PinInput data-testid="target" length={2} value={given()} onChange={changed} />
      )),
      act: (target) => {
        const [first] = target.querySelectorAll("input");
        first.focus();
        first.value = "1";
        first.dispatchEvent(new InputEvent("input", { bubbles: true }));
      },
      state: (target) => {
        const cells = [...target.querySelectorAll("input")];
        return {
          shown: cells.map(({ value }) => value),
          focused: cells.findIndex((cell) => cell === document.activeElement),
        };
      },
    },
  },
  Tabs: {
    alone: {
      view: holding<string | null>("a", ({ given, changed }) => (
        <Tabs defaultValue="a" value={given()} onChange={changed}>
          <Tabs.List aria-label="Tabs">
            <Tabs.Tab value="a">A</Tabs.Tab>
            <Tabs.Tab data-testid="target" value="b">
              B
            </Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="a">A</Tabs.Panel>
          <Tabs.Panel value="b">B</Tabs.Panel>
        </Tabs>
      )),
      act: press,
      state: attribute("aria-selected"),
    },
  },
  Textarea: {
    alone: typed(({ given, changed }) => (
      <Textarea
        aria-label="Textarea"
        data-testid="target"
        value={given()}
        onInput={(event) => changed(event.currentTarget.value)}
      />
    )),
  },
  TextInput: {
    alone: typed(({ given, changed }) => (
      <TextInput
        aria-label="TextInput"
        data-testid="target"
        value={given()}
        onInput={(event) => changed(event.currentTarget.value)}
      />
    )),
  },
  Toggle: {
    alone: {
      view: holding(false, ({ given, changed }) => (
        <Toggle active={given()} data-testid="target" onActiveChange={changed}>
          Toggle
        </Toggle>
      )),
      act: press,
      state: attribute("aria-pressed"),
    },
  },
};

const frames = async (count: number) => {
  for (let frame = 0; frame < count; frame += 1) await new Promise(requestAnimationFrame);
};

const everyCase = Object.entries(cases).flatMap(([name, ways]) =>
  Object.entries(ways).flatMap(([way, held]) =>
    [false, true].map((controlled) => ({
      label: `${name}, ${way}, ${controlled ? "controlled" : "uncontrolled"}`,
      controlled,
      ...held,
    })),
  ),
);

test.for(everyCase)(
  "$label shows the user's change at once when onChange starts a load",
  async ({ view, act, state, controlled }) => {
    const load = Promise.withResolvers<string>();
    const [asked, setAsked] = createSignal(false);
    const Page = () => {
      const data = createMemo(() => (asked() ? load.promise : "before"));
      return (
        <>
          {view(controlled, () => setAsked(true))}
          <Loading fallback="...">
            <output data-testid="data">{data()}</output>
          </Loading>
        </>
      );
    };
    using page = shown(() => <Page />);
    await frames(2);
    const before = state(page.get("target"));
    act(page.get("target"));
    await frames(3);
    const whileItLoads = state(page.get("target"));
    expect(page.get("data").textContent).toBe("before");
    expect(whileItLoads).not.toEqual(before);
    load.resolve("after");
    await expect.poll(() => page.get("data").textContent).toBe("after");
    expect(state(page.get("target"))).toEqual(whileItLoads);
  },
);

test("Tabs mark the pressed tab at once and keep the panel before it until the next one's content has loaded", async () => {
  const load = Promise.withResolvers<string>();
  const Late = () => {
    const text = createMemo(() => load.promise);
    return <p>{text()}</p>;
  };
  using page = shown(() => (
    <Loading fallback="...">
      <Tabs defaultValue="a" keepMounted={false}>
        <Tabs.List aria-label="Tabs">
          <Tabs.Tab value="a">A</Tabs.Tab>
          <Tabs.Tab data-testid="target" value="b">
            B
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel data-testid="first" value="a">
          First
        </Tabs.Panel>
        <Tabs.Panel data-testid="second" value="b">
          <Late />
        </Tabs.Panel>
      </Tabs>
    </Loading>
  ));
  const look = () => ({
    selected: page.get("target").getAttribute("aria-selected"),
    first: page.get("first").checkVisibility() && page.get("first").textContent,
    second: page.get("second").checkVisibility() && page.get("second").textContent,
  });
  await frames(2);
  page.get("target").click();
  await frames(3);
  expect(look()).toEqual({ selected: "true", first: "First", second: false });
  load.resolve("Second");
  await expect.poll(look).toEqual({ selected: "true", first: false, second: "Second" });
});
