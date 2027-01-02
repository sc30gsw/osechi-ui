import { join } from "node:path";
import { createComponent, type JSX, renderToString } from "@solidjs/web";
import type { CompiledStyles } from "@stylexjs/stylex";
import * as fc from "fast-check";
import { expect, expectTypeOf, test } from "vite-plus/test";
import type * as Headless from "#/src/headless.ts";
import type * as Parts from "#/src/parts.ts";
import { dist } from "#/tests/built-library.ts";
import { classesOf, declarationsIn, elementsOf, valuesOf } from "#/tests/markup.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const { bindSlot, createBehaviour, notBlank, partId, tabs } = (await import(
  join(dist, "headless.js")
)) as typeof Headless;
const { createParts } = (await import(join(dist, "parts.js"))) as typeof Parts;

const generatedRuns = 300;
const events = ["onClick", "onKeyDown", "onFocus"] as const;
const sources = ["consumer", "component", "behaviour"] as const;

type Source = (typeof sources)[number];
type EventName = (typeof events)[number];
type Handled = { defaultPrevented: boolean; preventDefault: () => void };
type Drawn = {
  id: string | undefined;
  hasRef: boolean;
  handlers: Partial<Record<EventName, { prevents: boolean; bound: boolean }>>;
  attributes: Record<string, string>;
  class: string | undefined;
  style: Record<string, string> | string | undefined;
};

const word = fc.stringMatching(/^[a-z]{1,6}$/);
const sdkOwnedPlacement = [
  "position",
  "top",
  "right",
  "bottom",
  "left",
  "inset",
  "inset-block",
  "inset-block-start",
  "inset-block-end",
  "inset-inline",
  "inset-inline-start",
  "inset-inline-end",
  "margin",
  "margin-top",
  "margin-right",
  "margin-bottom",
  "margin-left",
  "margin-block",
  "margin-block-start",
  "margin-block-end",
  "margin-inline",
  "margin-inline-start",
  "margin-inline-end",
];
const oursOverTheSdk = [
  "color",
  "width",
  "height",
  "padding",
  "padding-top",
  "z-index",
  "translate",
  "display",
  "margin-trim",
  "scroll-margin-top",
  "positioned",
  "inset-x",
];

function isSdkOwned(property: string): boolean {
  return sdkOwnedPlacement.includes(property) || property.startsWith("--");
}

const declarationsDrawn = fc.dictionary(
  fc.constantFrom("color", "margin", "--gap", "position", "inset-inline-start", "top", "width"),
  word,
  { maxKeys: 4 },
);
const drawn: fc.Arbitrary<Drawn> = fc.record({
  id: fc.option(word, { nil: undefined }),
  hasRef: fc.boolean(),
  handlers: fc.dictionary(
    fc.constantFrom(...events),
    fc.record({ prevents: fc.boolean(), bound: fc.boolean() }),
  ),
  attributes: fc.dictionary(fc.constantFrom("title", "role", "data-state", "tabindex"), word),
  class: fc.option(word, { nil: undefined }),
  style: fc.option(
    fc.oneof(
      declarationsDrawn,
      declarationsDrawn.map((style) =>
        Object.entries(style)
          .map(([property, value]) => `${property}:${value};`)
          .join(""),
      ),
      declarationsDrawn.map((style) =>
        Object.entries(style)
          .map(([property, value]) => `${property}:${value}`)
          .join(";"),
      ),
    ),
    { nil: undefined },
  ),
});

function event(): Handled {
  return {
    defaultPrevented: false,
    preventDefault() {
      this.defaultPrevented = true;
    },
  };
}

function propsOf(source: Source, given: Drawn, calls: string[]): Record<string, unknown> {
  const handlers = Object.entries(given.handlers).map(([name, { prevents, bound }]) => {
    const handle = (handled: Handled) => {
      calls.push(`${source} ${name}`);
      if (prevents) handled.preventDefault();
    };
    return [name, bound ? [(_: unknown, handled: Handled) => handle(handled), source] : handle];
  });
  return {
    ...given.attributes,
    ...Object.fromEntries(handlers),
    ...(given.id === undefined ? {} : { id: given.id }),
    ...(given.hasRef ? { ref: () => calls.push(`${source} ref`) } : {}),
    ...(given.class === undefined ? {} : { class: given.class }),
    ...(given.style === undefined
      ? {}
      : { style: source === "behaviour" ? declared(given.style) : given.style }),
  };
}

function declared(style: unknown): Record<string, string> {
  return typeof style === "string"
    ? Object.fromEntries(declarationsIn(style))
    : { ...(style as Record<string, string> | undefined) };
}

test(
  "bindSlot gives the behaviour only attributes, the consumer's over the component's, and merges what it returns in one order: each event reaches the consumer's handler, then the component's, then the behaviour's, until one prevents its default; refs run in that order; the id is the first of them given; the class is ours alone; a declaration of the behaviour's style gives way to ours, except a placement property or a custom property, which the behaviour's keeps",
  { tags: ["rule:part-bound-behaviour-slot"] },
  async (context) => {
    await assertProperty(
      context,
      fc.property(drawn, drawn, drawn, (consumer, component, behaviour) => {
        const calls: string[] = [];
        const given = { consumer, component, behaviour };
        const [ours, own, theirs] = sources.map((source) => propsOf(source, given[source], calls));
        const seen: Record<string, unknown>[] = [];
        const bound = bindSlot(ours, own, (attributes) => {
          seen.push({ ...attributes });
          return theirs;
        });

        expect(seen).toEqual([
          {
            ...component.attributes,
            ...consumer.attributes,
            id: consumer.id ?? component.id,
          },
        ]);
        for (const name of events) {
          calls.length = 0;
          const handled = event();
          const expected: string[] = [];
          for (const source of sources) {
            const handler = given[source].handlers[name];
            if (handler === undefined) continue;
            expected.push(`${source} ${name}`);
            if (handler.prevents) break;
          }
          (bound[name] as ((handled: Handled) => void) | undefined)?.(handled);
          expect(calls, name).toEqual(expected);
        }
        calls.length = 0;
        for (const ref of bound.ref as (() => void)[]) ref();
        expect(calls).toEqual(
          sources.filter((source) => given[source].hasRef).map((source) => `${source} ref`),
        );
        expect(bound.id).toBe(consumer.id ?? component.id ?? behaviour.id);
        expect(bound.class).toBe(consumer.class);
        const sdkStyle = declared(behaviour.style);
        expect(declared(bound.style)).toEqual({
          ...sdkStyle,
          ...declared(consumer.style),
          ...Object.fromEntries(Object.entries(sdkStyle).filter(([name]) => isSdkOwned(name))),
        });
        for (const [name, value] of Object.entries(behaviour.attributes)) {
          expect(bound[name], `the behaviour's ${name}`).toBe(value);
        }
      }),
      { numRuns: generatedRuns },
    );
  },
);

test(
  "bindSlot reaches the consumer's and the component's handlers with an event whose default is already prevented, and the behaviour's only with one that is not",
  { tags: ["rule:part-bound-behaviour-slot"] },
  () => {
    for (const prevented of [false, true]) {
      const calls: string[] = [];
      const bound = bindSlot(
        { onClick: () => calls.push("consumer") },
        { onClick: () => calls.push("component") },
        () => ({ onClick: () => calls.push("behaviour") }),
      );
      const handled = { ...event(), defaultPrevented: prevented };

      (bound.onClick as (handled: Handled) => void)(handled);

      expect(calls, `prevented: ${prevented}`).toEqual(
        prevented ? ["consumer", "component"] : ["consumer", "component", "behaviour"],
      );
    }
  },
);

test(
  "bindSlot passes an event that the slot's hears refuses to the consumer's and the component's handlers, and not to the behaviour's",
  { tags: ["rule:part-bound-behaviour-slot"] },
  () => {
    for (const heard of [true, false]) {
      const calls: string[] = [];
      const says = (name: string) => ({ onKeyDown: () => void calls.push(name) });
      const bound = bindSlot(says("consumer"), says("component"), () => says("behaviour"), {
        hears: () => heard,
      });
      (bound["onKeyDown"] as (given: Handled) => void)(event());
      expect(calls).toEqual(["consumer", "component", ...(heard ? ["behaviour"] : [])]);
    }
  },
);

test(
  "bindSlot keeps the behaviour's value of each placement property and of any custom property it returns over the consumer's, as an object or as a string, and the consumer's value of every other property",
  { tags: ["rule:part-bound-behaviour-slot"] },
  () => {
    const custom = ["--osechi-gap", "--dialog-stack", "--x"];
    const valueOf = (property: string, consumer: Record<string, string> | string) =>
      declared(bindSlot({ style: consumer }, {}, () => ({ style: { [property]: "sdk" } })).style)[
        property
      ];
    for (const property of [...sdkOwnedPlacement, ...custom]) {
      expect(valueOf(property, { [property]: "ours" }), property).toBe("sdk");
      expect(valueOf(property, `${property}:ours;`), `${property} as a string`).toBe("sdk");
    }
    for (const property of oursOverTheSdk) {
      expect(valueOf(property, { [property]: "ours" }), property).toBe("ours");
      expect(valueOf(property, `${property}:ours;`), `${property} as a string`).toBe("ours");
    }
  },
);

test("bindSlot adds no prop of its own but the id, ref, class and style, and no handler for an attribute whose name only holds one", () => {
  const bound = bindSlot({ "data-onTop": "yes" }, {}, (attributes) => attributes);

  expect(Object.keys(bound).sort()).toEqual(["class", "data-onTop", "id", "ref", "style"]);
  expect(bound["data-onTop"]).toBe("yes");
});

test("bindSlot tells the behaviour the component's id when the consumer's is undefined", () => {
  const told: unknown[] = [];
  bindSlot({ id: undefined }, { id: "own" }, (attributes) => {
    told.push(attributes.id);
    return {};
  });
  expect(told).toEqual(["own"]);
});

test("bindSlot leaves a part where the behaviour placed it when the consumer writes a shorthand over it", () => {
  const given = bindSlot({ style: { inset: "4px", color: "red" } }, {}, () => ({
    style: { top: "1px", left: "2px", color: "blue" },
  }));
  const written = Object.keys({ ...(given.style as Record<string, string>) });
  expect(written.slice(-2)).toEqual(["top", "left"]);
});

test("partId names a part after the base id and the value, and gives none without a base id", () => {
  expect(partId("list", "tab", "one")).toBe("list-tab-one");
  expect(partId(undefined, "tab", "one")).toBeUndefined();
});

test.each([undefined, null, 5, "", "  "])("notBlank refuses %j and names the part", (value) => {
  expect(() => notBlank("Tabs.Tab", value)).toThrow(
    "Tabs.Tab must be given a value that is not blank.",
  );
});

test("notBlank gives a value back as it is", () => {
  expect(notBlank("Tabs.Tab", " one ")).toBe(" one ");
});

test("bindSlot keeps a consumer's last declaration that has no closing semicolon, and the consumer's value of a placement property that the behaviour leaves undefined", () => {
  const sdk = { top: "0", "--tree-level": "2" };
  const given = bindSlot({ style: "color:red" }, {}, () => ({ style: sdk }));
  expect(declared(given.style)).toEqual({ color: "red", top: "0", "--tree-level": "2" });

  const left = bindSlot({ style: { top: "4px" } }, {}, () => ({
    style: { top: undefined, color: "blue" },
  }));
  expect({ ...(left.style as Record<string, string>) }).toEqual({ top: "4px", color: "blue" });
});

test(
  "bindSlot takes the value of each attribute it is told is ours from the consumer's attributes over the component's, even when that is nothing, and the behaviour's value of every other attribute",
  { tags: ["rule:part-bound-behaviour-slot"] },
  async (context) => {
    const attribute = fc.option(word, { nil: undefined });
    await assertProperty(
      context,
      fc.property(
        fc.record({ consumer: attribute, component: attribute, behaviour: word }),
        fc.boolean(),
        (given, listed) => {
          const styled = given.consumer === undefined ? {} : { title: given.consumer };
          const own = given.component === undefined ? {} : { title: given.component };
          const bound = bindSlot(
            styled,
            own,
            () => ({ title: given.behaviour, role: "sdk" }),
            listed ? { ours: ["title"] } : {},
          );

          expect(bound.role).toBe("sdk");
          expect(bound.title).toBe(listed ? (given.consumer ?? given.component) : given.behaviour);
        },
      ),
      { numRuns: generatedRuns },
    );
  },
);

test(
  "bindSlot gives sdkStyle the behaviour's style, and merges what it gives back as the behaviour's own: under ours, but for a placement property or a custom property",
  { tags: ["rule:part-bound-behaviour-slot"] },
  async (context) => {
    await assertProperty(
      context,
      fc.property(declarationsDrawn, declarationsDrawn, declarationsDrawn, (ours, sdk, instead) => {
        const seen: unknown[] = [];
        const bound = bindSlot({ style: ours }, {}, () => ({ style: sdk }), {
          sdkStyle: (written) => {
            seen.push({ ...written });
            return instead as JSX.CSSProperties;
          },
        });

        expect(declared(bound.style)).toEqual({
          ...instead,
          ...ours,
          ...Object.fromEntries(Object.entries(instead).filter(([name]) => isSdkOwned(name))),
        });
        expect(seen[0]).toEqual(sdk);
      }),
      { numRuns: generatedRuns },
    );
  },
);

test("bind styles a bound part with the props its slot is given for it, and a part it does not bind with the props that part is asked with", () => {
  const Given = () => {
    const behaviour = createBehaviour(tabs, () => ({ value: null }));
    const { root, part } = behaviour.bind(createParts("Probe", compiled, {}, { keep: [] }), {
      root: { slot: "root" },
      list: { slot: "list", given: () => ({ class: "given-list", "data-given": "list" }) },
    });
    return (
      <div {...root}>
        <div {...part("list")}> </div>
        <div {...part("panel", () => ({ class: "given-panel", "data-given": "panel" }))}> </div>
      </div>
    );
  };
  const [, list, panel] = elementsOf(renderToString(() => createComponent(Given, {})));

  expect(classesOf(list)).toEqual(["probe-list", "osechi-Probe-list", "given-list"]);
  expect([valuesOf(list, "role"), valuesOf(list, "data-given")]).toEqual([["tablist"], ["list"]]);
  expect(classesOf(panel)).toEqual(["probe-panel", "osechi-Probe-panel", "given-panel"]);
  expect([valuesOf(panel, "role"), valuesOf(panel, "data-given")]).toEqual([[], ["panel"]]);
});

function Switched(props: { applies: boolean }) {
  const behaviour = createBehaviour(
    tabs,
    () => ({ value: null }),
    () => props.applies,
  );
  const { root, part } = behaviour.bind(createParts("Probe", compiled, {}, { keep: [] }), {
    root: { slot: "root" },
    list: { slot: "list" },
  });
  return (
    <div {...root}>
      <div {...part("list")} />
    </div>
  );
}

test(
  "createBehaviour binds the SDK's slots only while applies holds, and keeps the styled parts and the consumer's attributes either way",
  { tags: ["rule:part-bound-behaviour-slot"] },
  async (context) => {
    await assertProperty(
      context,
      fc.property(fc.boolean(), (applies) => {
        const html = renderToString(() => createComponent(Switched, { applies }));
        const [root, list] = elementsOf(html);

        expect(valuesOf(list, "role")).toEqual(applies ? ["tablist"] : []);
        expect(valuesOf(root, "data-orientation")).toEqual(applies ? ["horizontal"] : []);
        expect(classesOf(root)).toEqual(["probe-root", "osechi-Probe-root"]);
        expect(classesOf(list)).toEqual(["probe-list", "osechi-Probe-list"]);
      }),
      { numRuns: 2 },
    );
  },
);

function compiledAs(name: string): CompiledStyles {
  return { $$css: true, display: `probe-${name}` } as unknown as CompiledStyles;
}

test("bindSlot binds props that carry a symbol key, as Solid's own props proxies do", () => {
  const marker = Symbol("marker");
  const bound = bindSlot({ [marker]: "ours", title: "t" }, {}, (attributes) => ({
    ...attributes,
    role: "tab",
  }));

  expect({ ...bound }).toMatchObject({ title: "t", role: "tab" });
});

const compiled = {
  root: compiledAs("root"),
  list: compiledAs("list"),
  tab: compiledAs("tab"),
  panel: compiledAs("panel"),
};

type ProbeProps = {
  class?: string;
  style?: Record<string, string>;
  id?: string;
  tabId?: string;
  disabled: boolean;
  preventsClick: boolean;
  onChange: (value: string | null) => void;
  calls: string[];
  capture: (tab: Record<string, unknown>) => void;
};

function Probe(props: ProbeProps) {
  const behaviour = createBehaviour(tabs, () => ({
    value: null,
    onValueChange: (value: string | null, details: { cancel: () => void }) => {
      props.onChange(value);
      details.cancel();
    },
  }));
  const { root, part } = behaviour.bind(
    createParts("Probe", compiled, props, {
      keep: ["tabId", "disabled", "preventsClick", "onChange", "calls", "capture"],
    }),
    {
      root: { slot: "root" },
      list: { slot: "list" },
      tab: {
        slot: "tab",
        props: () => ({ value: "one", disabled: props.disabled }),
        own: {
          id: props.tabId,
          onClick: (handled: Handled) => {
            props.calls.push("component");
            if (props.preventsClick) handled.preventDefault();
          },
        },
      },
      panel: { slot: "panel", props: () => ({ value: "one", keepMounted: true }) },
    },
  );
  props.capture(part("tab"));
  return (
    <div {...root}>
      <div {...part("list")}>
        <button {...part("tab")} />
      </div>
      <div {...part("panel")} />
    </div>
  );
}

test("bound to the SDK's tabs slots, each part keeps exactly our classes and our style, takes the SDK's role, takes our id where we give one and the SDK's where we do not, with the panel labelled by whichever the tab has, and a click reaches the component's handler and then selects through the SDK unless the component prevented its default or the tab is disabled", async (context) => {
  await assertProperty(
    context,
    fc.property(
      fc.record({
        class: fc.option(word, { nil: undefined }),
        id: fc.option(word, { nil: undefined }),
        tabId: fc.option(word, { nil: undefined }),
        disabled: fc.boolean(),
        preventsClick: fc.boolean(),
      }),
      (given) => {
        const calls: string[] = [];
        let tab: Record<string, unknown> = {};
        const html = renderToString(() =>
          createComponent(Probe, {
            ...given,
            style: { color: "red" },
            calls,
            onChange: (value) => calls.push(`selected ${value}`),
            capture: (captured) => (tab = captured),
          }),
        );
        const [root, list, button, panel] = elementsOf(html);
        const rendered = { root, list, tab: button, panel };

        for (const [name, element] of Object.entries(rendered)) {
          expect(classesOf(element), `the classes of ${name}`).toEqual([
            `probe-${name}`,
            `osechi-Probe-${name}`,
            ...(name === "root" && given.class !== undefined ? [given.class] : []),
          ]);
          expect(valuesOf(element, "style"), `the style of ${name}`).toEqual(
            name === "root" ? ["color:red"] : [],
          );
        }
        expect(valuesOf(root, "id")).toEqual(given.id === undefined ? [] : [given.id]);
        expect(valuesOf(list, "role")).toEqual(["tablist"]);
        expect(valuesOf(button, "role")).toEqual(["tab"]);
        expect(valuesOf(panel, "role")).toEqual(["tabpanel"]);
        expect(valuesOf(button, "id")).toEqual([
          given.tabId ?? expect.stringMatching(/^ui-sdk-.+-tab-one$/),
        ]);
        expect(valuesOf(panel, "aria-labelledby")).toEqual(valuesOf(button, "id"));

        (tab.onClick as (handled: Handled) => void)(event());
        expect(calls).toEqual(
          given.preventsClick || given.disabled ? ["component"] : ["component", "selected one"],
        );
      },
    ),
    { numRuns: generatedRuns },
  );
});

type ListedProps = Pick<ProbeProps, "class"> & { labels: Readonly<Record<string, string>> };

function Listed(props: ListedProps) {
  const behaviour = createBehaviour(tabs, () => ({ value: null }));
  const { root, part } = behaviour.bind(
    createParts("Probe", compiled, props, { keep: ["labels"] }),
    {
      root: { slot: "root" },
      list: { slot: "list" },
      tab: (value: string, place: number) => ({
        slot: "tab",
        props: () => ({ value }),
        own: { title: "ours", "data-place": place },
      }),
    },
  );
  return (
    <div {...root}>
      <div {...part("list")}>
        {Object.keys(props.labels).map((value, place) => (
          <button
            {...part(
              "tab",
              () => ({ "aria-label": props.labels[value], title: value }),
              value,
              place,
            )}
          />
        ))}
      </div>
    </div>
  );
}

test("a part whose slot is a function of the place is bound anew for each element, with that element's own props over the component's", () => {
  const html = renderToString(() =>
    createComponent(Listed, { labels: { one: "First", two: "Second" } }),
  );
  const [, , ...listed] = elementsOf(html);

  expect(listed.map((tab) => valuesOf(tab, "role"))).toEqual([["tab"], ["tab"]]);
  expect(listed.map((tab) => valuesOf(tab, "aria-label"))).toEqual([["First"], ["Second"]]);
  expect(listed.map((tab) => valuesOf(tab, "title"))).toEqual([["one"], ["two"]]);
  expect(listed.map((tab) => valuesOf(tab, "data-place"))).toEqual([["0"], ["1"]]);
  expect(listed.map((tab) => valuesOf(tab, "id"))).toEqual([
    [expect.stringMatching(/-tab-one$/)],
    [expect.stringMatching(/-tab-two$/)],
  ]);
});

test("a handler of the behaviour that a slot leaves unheard is not called, and the others are", () => {
  const calls: string[] = [];
  const bound = bindSlot(
    { onKeyDown: () => calls.push("consumer") },
    {},
    () => ({ onKeyDown: () => calls.push("sdk key"), onClick: () => calls.push("sdk click") }),
    { unheard: ["onKeyDown"] },
  );

  (bound.onKeyDown as (handled: Handled) => void)(event());
  (bound.onClick as (handled: Handled) => void)(event());
  expect(calls).toEqual(["consumer", "sdk click"]);
});

type Bind = Headless.Behaviour<typeof tabs>["bind"];
type ProbeParts = { root: object; part: (name: "list" | "tab" | "panel") => object };
type Binds<Slots> = Bind extends (parts: ProbeParts, slots: Slots) => unknown ? true : false;

type BindsARootOf<Root> = Bind extends (
  parts: { root: Root; part: (name: never) => object },
  slots: { root: { slot: "list" } },
) => unknown
  ? true
  : false;

test("bind refuses, in its type, parts whose root still takes children, and takes parts whose root has none or declares them never", () => {
  expectTypeOf<BindsARootOf<{ id?: string }>>().toEqualTypeOf<true>();
  expectTypeOf<BindsARootOf<{ id?: string; children?: never }>>().toEqualTypeOf<true>();
  expectTypeOf<BindsARootOf<{ id?: string; children?: JSX.Element }>>().toEqualTypeOf<false>();
  expectTypeOf<BindsARootOf<{ children: string }>>().toEqualTypeOf<false>();
});

test(
  "bind takes, in its type, a slot for the root and for each part the styles name, with the props that slot needs, and refuses a part the styles do not name, a slot the behaviour does not have, and a slot given without the props it needs",
  { tags: ["rule:file-seam-names-runtime"] },
  () => {
    expectTypeOf<Binds<{ root: { slot: "root" } }>>().toEqualTypeOf<true>();
    expectTypeOf<Binds<{ list: { slot: "list" } }>>().toEqualTypeOf<true>();
    expectTypeOf<
      Binds<{ tab: { slot: "tab"; props: () => { value: string } } }>
    >().toEqualTypeOf<true>();
    expectTypeOf<Binds<{ lst: { slot: "list" } }>>().toEqualTypeOf<false>();
    expectTypeOf<Binds<{ root: { slot: "root" }; lst: { slot: "list" } }>>().toEqualTypeOf<false>();
    expectTypeOf<Binds<{ list: { slot: "nonsense" } }>>().toEqualTypeOf<false>();
    expectTypeOf<Binds<{ tab: { slot: "tab" } }>>().toEqualTypeOf<false>();
  },
);

test("bind takes, in its type, only a ref and event handlers as the root's own props, whose attributes createParts gives, and attributes as another part's", () => {
  expectTypeOf<
    Binds<{ root: { slot: "root"; own: { ref: (node: Element) => void; onClick: () => void } } }>
  >().toEqualTypeOf<true>();
  expectTypeOf<
    Binds<{
      root: {
        slot: "root";
        own: {
          ref: readonly ((node: Element) => void)[];
          onKeyDown: readonly [(data: string, event: KeyboardEvent) => void, string];
        };
      };
    }>
  >().toEqualTypeOf<true>();
  expectTypeOf<Binds<{ root: { slot: "root"; own: { id: string } } }>>().toEqualTypeOf<false>();
  expectTypeOf<
    Binds<{ root: { slot: "root"; own: { id: () => string } } }>
  >().toEqualTypeOf<false>();
  expectTypeOf<
    Binds<{ root: { slot: "root"; own: { onClick: () => void; title: () => string } } }>
  >().toEqualTypeOf<false>();
  expectTypeOf<
    Binds<{ root: { slot: "root"; own: { "aria-label": string } } }>
  >().toEqualTypeOf<false>();
  expectTypeOf<Binds<{ list: { slot: "list"; own: { id: string } } }>>().toEqualTypeOf<true>();
});

test("bind refuses, in its type, a component's own props that carry a class or a style, which the bound part would drop", () => {
  expectTypeOf<Binds<{ list: { slot: "list"; own: { title: string } } }>>().toEqualTypeOf<true>();
  expectTypeOf<Binds<{ list: { slot: "list"; own: { class: string } } }>>().toEqualTypeOf<false>();
  expectTypeOf<
    Binds<{ list: { slot: "list"; own: { style: { color: string } } } }>
  >().toEqualTypeOf<false>();
  expectTypeOf<Binds<{ list: { slot: "list"; own: { style: string } } }>>().toEqualTypeOf<false>();
});
