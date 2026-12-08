import { createComponent, type JSX, render } from "@solidjs/web";
import {
  type Component,
  createMemo,
  createSignal,
  createStore,
  flush,
  Loading,
  merge,
} from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

const untyped = (component: unknown) => component as Component<Record<string, unknown>>;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

const Tabs = untyped(library.Tabs);
const TabsList = untyped(library.Tabs.List);
const TabsTab = untyped(library.Tabs.Tab);

function Tab(props: Record<string, unknown>) {
  return (
    <Tabs defaultValue="one">
      <TabsList aria-label="Tabs">
        <TabsTab value="one" {...props}>
          One
        </TabsTab>
      </TabsList>
    </Tabs>
  );
}

type Where = [
  where: string,
  component: Component<Record<string, unknown>>,
  props: (given: Record<string, boolean>) => Record<string, unknown>,
  selector: string,
];

const places: Where[] = [
  [
    "a Disclosure's root",
    untyped(library.Disclosure),
    (given) => ({ label: "Label", attributes: { root: given } }),
    "details",
  ],
  [
    "a Disclosure's content part",
    untyped(library.Disclosure),
    (given) => ({ label: "Label", attributes: { content: given } }),
    "details > div",
  ],
  [
    "the root of a Box around a wrapped Center",
    untyped(library.Box),
    (given) => ({ component: library.Center, attributes: { root: given } }),
    "div",
  ],
  [
    "a Disclosure's root, as a prop",
    untyped(library.Disclosure),
    (given) => ({ label: "Label", ...given }),
    "details",
  ],
  ["a TextInput's root, as a prop", untyped(library.TextInput), (given) => given, "input"],
  ["a tab's root bound to its slot, as a prop", Tab, (given) => given, '[role="tab"]'],
  [
    "the root of a Box around a wrapped Center, as a prop",
    untyped(library.Box),
    (given) => ({ component: library.Center, ...given }),
    "div",
  ],
];

const values: [key: string, given: boolean, written: string | null][] = [
  ["aria-hidden", true, "true"],
  ["aria-hidden", false, "false"],
  ["aria-expanded", false, "false"],
  ["ARIA-HIDDEN", true, "true"],
  ["hidden", true, ""],
  ["hidden", false, null],
];

test.each(places.flatMap((place) => values.map((value) => [...value, ...place] as const)))(
  "%s given %s is written as %s on %s",
  (key, given, written, _, component, props, selector) => {
    const host = document.createElement("div");
    document.body.append(host);
    try {
      const dispose = render(() => createComponent(component, props({ [key]: given })), host);
      try {
        expect(host.querySelector(selector)?.getAttribute(key)).toBe(written);
      } finally {
        dispose();
      }
    } finally {
      host.remove();
    }
  },
);

const passedThrough: [key: string, given: boolean][] = [
  ["aria-expanded", false],
  ["aria-expanded", true],
  ["aria-hidden", true],
];

test.each(passedThrough)(
  "a function given as a Box's component receives %s given %s as a prop unchanged",
  (key, given) => {
    const received: unknown[] = [];
    function Custom(props: JSX.HTMLAttributes<HTMLElement>) {
      received.push(Reflect.get(props, key));
      return <section {...props} />;
    }
    const host = document.createElement("div");
    document.body.append(host);
    try {
      const dispose = render(
        () => createComponent(untyped(library.Box), { component: Custom, [key]: given }),
        host,
      );
      try {
        expect(received).toEqual([given]);
      } finally {
        dispose();
      }
    } finally {
      host.remove();
    }
  },
);

function mounted(element: () => JSX.Element) {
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

test("a renderRoot that renders only its children renders them while an aria prop waits", () => {
  const Box = untyped(library.Box);
  using root = mounted(() => {
    const label = createMemo(() => new Promise<string>(() => {}));
    return (
      <Loading fallback="Waiting">
        <Box
          aria-label={label()}
          renderRoot={(given: { children: JSX.Element }) => <section>{given.children}</section>}
        >
          Hello
        </Box>
      </Loading>
    );
  });
  flush();

  expect(root.host.innerHTML).toBe("<section>Hello</section>");
});

test("a renderRoot reads its children once while an aria prop changes", () => {
  const Box = untyped(library.Box);
  const [pressed, setPressed] = createSignal(false);
  let reads = 0;
  using root = mounted(() => (
    <Box
      aria-pressed={pressed()}
      renderRoot={(given: { children: JSX.Element }) => (
        <section>
          {(() => {
            reads += 1;
            return given.children;
          })()}
        </section>
      )}
    >
      Hello
    </Box>
  ));
  for (const _ of [1, 2, 3, 4, 5]) {
    setPressed((was) => !was);
    flush();
  }

  expect(root.host.textContent).toBe("Hello");
  expect(reads).toBe(1);
});

const changed: [name: string, key: string, from: boolean, to: boolean][] = [
  ["Box", "aria-expanded", false, true],
  ["Button", "aria-pressed", true, false],
];

test.each(changed)(
  "a %s keeps its children when %s changes from %s to %s",
  (name, key, from, to) => {
    const component = untyped(library[name as keyof typeof library]);
    const [value, setValue] = createSignal(from);
    let made = 0;
    using root = mounted(() =>
      createComponent(component, {
        get [key]() {
          return value();
        },
        get children() {
          made += 1;
          return <span>Child</span>;
        },
      }),
    );
    const child = root.host.querySelector("span");
    setValue(to);
    flush();

    expect(root.host.querySelector(`[${key}]`)?.getAttribute(key)).toBe(String(to));
    expect(made).toBe(1);
    expect(root.host.querySelector("span")).toBe(child);
  },
);

test("an aria prop added and removed after the first render is written and taken away", () => {
  const [given, setGiven] = createStore<Record<string, boolean>>({});
  using root = mounted(() =>
    createComponent(untyped(library.Box), merge(given, { children: "Hello" })),
  );
  const written = () => root.host.querySelector("div")?.getAttribute("aria-expanded");
  const seen = [written()];
  setGiven((draft) => {
    draft["aria-expanded"] = false;
  });
  flush();
  seen.push(written());
  setGiven((draft) => {
    draft["aria-expanded"] = true;
  });
  flush();
  seen.push(written());
  setGiven((draft) => {
    delete draft["aria-expanded"];
  });
  flush();
  seen.push(written());

  expect(seen).toEqual([null, "false", "true", null]);
});

test("a renderRoot receives a boolean aria prop as the string the root writes", () => {
  const received: unknown[] = [];
  using _ = mounted(() =>
    createComponent(untyped(library.Box), {
      "aria-expanded": false,
      "aria-hidden": true,
      renderRoot: (given: Record<string, unknown>) => {
        received.push(given["aria-expanded"], given["aria-hidden"]);
        return <section />;
      },
    }),
  );

  expect(received).toEqual(["false", "true"]);
});

test("a Box keeps its children when a key that is not aria is added after the first render", () => {
  const [given, setGiven] = createStore<Record<string, string>>({});
  let made = 0;
  using root = mounted(() =>
    createComponent(
      untyped(library.Box),
      merge(given, {
        get children() {
          made += 1;
          return <span>Child</span>;
        },
      }),
    ),
  );
  const child = root.host.querySelector("span");
  setGiven((draft) => {
    draft.title = "Title";
  });
  flush();

  expect(root.host.querySelector("div")?.getAttribute("title")).toBe("Title");
  expect(made).toBe(1);
  expect(root.host.querySelector("span")).toBe(child);
});

const addedAndRemoved: [name: string, key: string][] = [
  ["Box", "aria-expanded"],
  ["Button", "aria-pressed"],
  ["Center", "aria-busy"],
];

test.each(addedAndRemoved)(
  "a %s keeps its children when %s is added and then removed after the first render",
  (name, key) => {
    const [given, setGiven] = createStore<Record<string, boolean>>({});
    let made = 0;
    using root = mounted(() =>
      createComponent(
        untyped(library[name as keyof typeof library]),
        merge(given, {
          get children() {
            made += 1;
            return <span>Child</span>;
          },
        }),
      ),
    );
    const child = root.host.querySelector("span");
    const seen = () => ({
      written: root.host.firstElementChild?.getAttribute(key),
      made,
      same: root.host.querySelector("span") === child,
    });
    setGiven((draft) => {
      draft[key] = false;
    });
    flush();
    const added = seen();
    setGiven((draft) => {
      delete draft[key];
    });
    flush();

    expect([added, seen()]).toEqual([
      { written: "false", made: 1, same: true },
      { written: null, made: 1, same: true },
    ]);
  },
);

test("a Box keeps its children when an async store resolves to a key set with an aria key added", async () => {
  const settled = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    flush();
  };
  const [round, setRound] = createSignal(0);
  let made = 0;
  using root = mounted(() => {
    const [given] = createStore<Record<string, unknown>>(
      async () => {
        const at = round();
        await Promise.resolve();
        return at === 0 ? { title: "Title" } : { title: "Title", "aria-expanded": false };
      },
      { title: "Title" },
    );
    return (
      <Loading fallback="Waiting">
        {createComponent(
          untyped(library.Box),
          merge(given, {
            get children() {
              made += 1;
              return <span>Child</span>;
            },
          }),
        )}
      </Loading>
    );
  });
  await settled();
  const child = root.host.querySelector("span");
  setRound(1);
  flush();
  await settled();

  expect(child).not.toBeNull();
  expect(root.host.querySelector("div")?.getAttribute("aria-expanded")).toBe("false");
  expect(made).toBe(1);
  expect(root.host.querySelector("span")).toBe(child);
});
