import { render } from "@solidjs/web";
import {
  action,
  createEffect,
  createMemo,
  createRoot,
  createSignal,
  flush,
  Loading,
  onSettled,
  Show,
} from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { atRest, ended, endsByHand, heldPartway } from "#/tests/moments.ts";
import { openSolidDiagnosticsGate } from "../../../tests/support/solid-diagnostics.ts";
import { holdBackStartedTransitions } from "#/tests/unstarted-transition.ts";

const { createAgent } = await import("#/dist/headless.js");
const { Accordion, createAccordion } = (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
await new Promise((loaded, failed) => {
  stylesheet.addEventListener("load", loaded);
  stylesheet.addEventListener("error", () => failed(new Error(`${stylesheet.href} did not load.`)));
  document.head.append(stylesheet);
});

function mounted(duration: number, controlled: boolean) {
  const [value, setValue] = createSignal<string | null>(null);
  const calls: string[] = [];
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <Accordion
        transitionDuration={duration}
        {...(controlled ? { value: value(), onChange: setValue } : {})}
      >
        <Accordion.Item value="shipping">
          <Accordion.Control>Shipping</Accordion.Control>
          <Accordion.Panel
            onTransitionStart={() => calls.push("start")}
            onTransitionEnd={() => calls.push("end")}
          >
            Shipping panel
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    ),
    host,
  );
  const control = () => host.querySelector<HTMLButtonElement>("button");
  return {
    calls,
    panel: () => host.querySelector<HTMLElement>('[role="region"]') as HTMLElement,
    press: async (callsAfter: number) => {
      control()?.click();
      flush();
      await expect.poll(() => calls.length, { timeout: 5000 }).toBe(callsAfter);
      await atRest();
    },
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

for (const [duration, moving] of [
  [0, "with no transition to run"],
  [50, "over a transition"],
] as const) {
  for (const controlled of [false, true]) {
    test(`${controlled ? "a controlled" : "an uncontrolled"} panel ${moving} reports the end of its opening and of its closing once each`, async () => {
      using accordion = mounted(duration, controlled);

      await accordion.press(2);
      expect(accordion.calls, "after the opening").toEqual(["start", "end"]);
      await accordion.press(4);
      expect(accordion.calls, "after the closing").toEqual(["start", "end", "start", "end"]);
    });
  }
}

test("a panel reports the end of its opening only once its transition has run, even when the engine has not yet started that transition when the behaviour asks", async () => {
  const opacities: string[] = [];
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <Accordion transitionDuration={50}>
        <Accordion.Item value="shipping">
          <Accordion.Control>Shipping</Accordion.Control>
          <Accordion.Panel
            onTransitionEnd={() => opacities.push(getComputedStyle(element).opacity)}
          >
            Shipping panel
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    ),
    host,
  );
  const element = host.querySelector<HTMLElement>('[role="region"]') as HTMLElement;
  holdBackStartedTransitions(element);

  host.querySelector<HTMLButtonElement>("button")?.click();
  flush();
  await expect.poll(() => opacities.length, { timeout: 5000 }).toBe(1);
  expect(opacities, "the panel's opacity when the end was reported").toEqual(["1"]);
  dispose();
  host.remove();
});

for (const [where, onAccordion, onPanel] of [
  ["on Accordion", { unstyled: true }, {}],
  ["on Accordion.Panel alone", {}, { unstyled: true }],
] as const) {
  test(`with unstyled ${where} a panel keeps its motion both ways, cut while it moves, and is hidden once closed`, async () => {
    const contentSize = 120;
    const calls: string[] = [];
    const host = document.createElement("div");
    document.body.append(host);
    const dispose = render(
      () => (
        <Accordion transitionDuration={endsByHand} {...onAccordion}>
          <Accordion.Item value="shipping">
            <Accordion.Control>Shipping</Accordion.Control>
            <Accordion.Panel onTransitionEnd={() => calls.push("end")} {...onPanel}>
              <div style={{ height: `${contentSize}px` }}>Shipping panel</div>
            </Accordion.Panel>
          </Accordion.Item>
        </Accordion>
      ),
      host,
    );
    try {
      const panel = host.querySelector<HTMLElement>('[role="region"]') as HTMLElement;
      expect(panel.checkVisibility(), "closed").toBe(false);
      for (const open of [true, false]) {
        calls.length = 0;
        host.querySelector<HTMLButtonElement>("button")?.click();
        flush();
        await heldPartway(panel);
        const { height, opacity, overflow } = getComputedStyle(panel);
        expect(Number.parseFloat(height), "partway").toBeGreaterThan(0);
        expect(Number.parseFloat(height), "partway").toBeLessThan(contentSize);
        expect(Number(opacity), "fading").toBeLessThan(1);
        expect(overflow, "cut").toBe("clip");
        await ended(panel);
        await expect.poll(() => calls).toEqual(["end"]);
        expect(panel.checkVisibility(), "at rest").toBe(open);
        expect(panel.hasAttribute("data-moving"), "at rest").toBe(false);
      }
    } finally {
      dispose();
      host.remove();
    }
  });
}

for (const controlled of [false, true]) {
  test(`${controlled ? "a controlled" : "an uncontrolled"} panel with no transition to run is at rest after it opens and after it closes`, async () => {
    using accordion = mounted(0, controlled);

    await accordion.press(2);
    expect(accordion.panel().hasAttribute("data-moving"), "after the opening").toBe(false);
    await accordion.press(4);
    expect(accordion.panel().hasAttribute("data-moving"), "after the closing").toBe(false);
  });
}

for (const [from, to, change] of [
  ["a", "b", "open"],
  ["b", "a", "closed"],
] as const) {
  test(`an item given the value of ${change === "open" ? "an open" : "a closed"} item shows another item, with no movement and no report of one`, async () => {
    const [value, setValue] = createSignal<string>(from);
    const calls: string[] = [];
    const host = document.createElement("div");
    document.body.append(host);
    const dispose = render(
      () => (
        <Accordion unstyled defaultValue="b" transitionDuration={50}>
          <Accordion.Item value={value()}>
            <Accordion.Control>Shipping</Accordion.Control>
            <Accordion.Panel
              onTransitionStart={() => calls.push("start")}
              onTransitionEnd={() => calls.push("end")}
            >
              Shipping panel
            </Accordion.Panel>
          </Accordion.Item>
        </Accordion>
      ),
      host,
    );
    try {
      const panel = host.querySelector<HTMLElement>('[role="region"]') as HTMLElement;
      setValue(to);
      flush();
      expect(panel.hasAttribute("data-moving"), "at the change").toBe(false);
      await atRest();
      expect(panel.hasAttribute("data-moving"), "after it").toBe(false);
      expect(getComputedStyle(panel).overflow).toBe("visible");
      expect(panel.checkVisibility()).toBe(change === "open");
      expect(calls).toEqual([]);

      host.querySelector<HTMLButtonElement>("button")?.click();
      flush();
      await expect.poll(() => calls).toEqual(["start", "end"]);
      expect(panel.hasAttribute("data-moving"), "after a press").toBe(false);
    } finally {
      dispose();
      host.remove();
    }
  });
}

function heldLoads(page: () => string | null | undefined) {
  const loads: (() => void)[] = [];
  return {
    load: () => new Promise<void>((resolve) => loads.push(resolve)),
    lands: (text: string) =>
      expect
        .poll(() => {
          for (const land of loads.splice(0)) land();
          return page();
        })
        .toBe(text),
  };
}

function mountedBesideAFetch(duration: number) {
  const [tab, setTab] = createSignal<string | null>(null);
  const calls: string[] = [];
  const host = document.createElement("div");
  document.body.append(host);
  const page = () => host.querySelector("output")?.textContent;
  const { load, lands } = heldLoads(page);
  const Fetched = () => {
    const page = createMemo(async () => {
      const shown = tab();
      await load();
      return `Page ${shown}`;
    });
    return <output>{page()}</output>;
  };
  const dispose = render(
    () => (
      <>
        <Accordion unstyled transitionDuration={duration} onChange={(next) => setTab(next)}>
          <Accordion.Item value="shipping">
            <Accordion.Control>Shipping</Accordion.Control>
            <Accordion.Panel
              onTransitionStart={() => calls.push("start")}
              onTransitionEnd={() => calls.push("end")}
            >
              Shipping panel
            </Accordion.Panel>
          </Accordion.Item>
        </Accordion>
        <Loading fallback="Loading">
          <Fetched />
        </Loading>
      </>
    ),
    host,
  );
  return {
    calls,
    page,
    lands,
    panel: () => host.querySelector<HTMLElement>('[role="region"]') as HTMLElement,
    press: () => host.querySelector<HTMLButtonElement>("button")?.click(),
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

for (const duration of [0, 50]) {
  for (const flushed of [true, false]) {
    test(`a panel moving for ${duration}ms, pressed ${flushed ? "with" : "without"} a flush, reports each start and end once and is left at rest when its onChange starts a longer fetch`, async () => {
      using accordion = mountedBesideAFetch(duration);
      await accordion.lands("Page null");
      const reported: string[] = [];
      for (const opened of ["shipping", null]) {
        accordion.press();
        if (flushed) flush();
        reported.push("start", "end");
        await expect.poll(() => accordion.calls, { interval: 10 }).toEqual(reported);
        expect(accordion.page(), "the fetch still holds the page").not.toBe(`Page ${opened}`);
        await expect
          .poll(() => accordion.panel().hasAttribute("data-moving"), { interval: 10 })
          .toBe(false);

        await accordion.lands(`Page ${opened}`);
        await atRest();
        expect(accordion.calls, "once the page has come").toEqual(reported);
        expect(accordion.panel().hasAttribute("data-moving"), "at rest").toBe(false);
        expect(accordion.panel().checkVisibility()).toBe(opened !== null);
        if (opened !== null)
          expect(getComputedStyle(accordion.panel()).overflow, "open at rest").toBe("visible");
      }
    });
  }
}

test("an unstyled panel is cut while it moves, both ways, when its onChange starts a fetch that outlasts the movement", async () => {
  using accordion = mountedBesideAFetch(endsByHand);
  await accordion.lands("Page null");
  for (const opened of ["shipping", null]) {
    accordion.calls.length = 0;
    accordion.press();
    await heldPartway(accordion.panel());
    expect(accordion.calls, "partway").toEqual(["start"]);
    expect(getComputedStyle(accordion.panel()).overflow, "partway").toBe("clip");
    await ended(accordion.panel());
    await expect.poll(() => accordion.calls).toEqual(["start", "end"]);
    await accordion.lands(`Page ${opened}`);
    await atRest();
    expect(accordion.calls).toEqual(["start", "end"]);
  }
});

test("a panel closed again before it has opened, all during one fetch, reports two starts and one end", async () => {
  using accordion = mountedBesideAFetch(endsByHand);
  await accordion.lands("Page null");
  accordion.press();
  await heldPartway(accordion.panel());
  accordion.press();
  await expect.poll(() => accordion.calls).toEqual(["start", "start"]);
  await ended(accordion.panel());
  await expect.poll(() => accordion.calls).toEqual(["start", "start", "end"]);
  await accordion.lands("Page null");
  await atRest();
  expect(accordion.calls).toEqual(["start", "start", "end"]);
  expect(accordion.panel().hasAttribute("data-moving")).toBe(false);
  expect(accordion.panel().checkVisibility()).toBe(false);
});

for (const duration of [0, 100]) {
  test(`an item whose own press takes it away throws nothing and reports no end, over ${duration}ms`, async () => {
    const [item, setItem] = createSignal<{ id: string } | null>({ id: "shipping" });
    const calls: string[] = [];
    const errors: string[] = [];
    const caught = (event: ErrorEvent) => {
      errors.push(event.message);
      event.preventDefault();
    };
    window.addEventListener("error", caught);
    const host = document.createElement("div");
    document.body.append(host);
    const dispose = render(
      () => (
        <Accordion transitionDuration={duration} onChange={() => setItem(null)}>
          <Show when={item()}>
            {(shown) => (
              <Accordion.Item value={shown().id}>
                <Accordion.Control>Shipping</Accordion.Control>
                <Accordion.Panel onTransitionEnd={() => calls.push("end")}>
                  Shipping panel
                </Accordion.Panel>
              </Accordion.Item>
            )}
          </Show>
        </Accordion>
      ),
      host,
    );
    try {
      host.querySelector<HTMLButtonElement>("button")?.click();
      flush();
      await atRest();
      expect(host.querySelector("button"), "the item is gone").toBeNull();
      expect(errors).toEqual([]);
      expect(calls).toEqual([]);
    } finally {
      window.removeEventListener("error", caught);
      dispose();
      host.remove();
    }
  });
}

test("a panel taken away while its transition runs reports no end", async () => {
  const calls: string[] = [];
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <Accordion transitionDuration={endsByHand}>
        <Accordion.Item value="shipping">
          <Accordion.Control>Shipping</Accordion.Control>
          <Accordion.Panel onTransitionEnd={() => calls.push("end")}>
            Shipping panel
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    ),
    host,
  );
  const panel = host.querySelector<HTMLElement>('[role="region"]') as HTMLElement;
  holdBackStartedTransitions(panel);
  host.querySelector<HTMLButtonElement>("button")?.click();
  flush();
  await heldPartway(panel);
  dispose();
  host.remove();
  await atRest();
  expect(calls).toEqual([]);
});

for (const controlled of [false, true]) {
  test(`${controlled ? "a controlled" : "an uncontrolled"} panel whose content is mounted only while it is open grows to its content's height over its transition`, async () => {
    const [value, setValue] = createSignal<string | null>(null);
    const host = document.createElement("div");
    document.body.append(host);
    const dispose = render(
      () => (
        <Accordion
          keepMounted={false}
          transitionDuration={endsByHand}
          {...(controlled ? { value: value(), onChange: setValue } : {})}
        >
          <Accordion.Item value="shipping">
            <Accordion.Control>Shipping</Accordion.Control>
            <Accordion.Panel>
              <div style={{ height: "100px" }}>Shipping panel</div>
            </Accordion.Panel>
          </Accordion.Item>
        </Accordion>
      ),
      host,
    );
    try {
      const panel = host.querySelector<HTMLElement>('[role="region"]') as HTMLElement;
      expect(panel.childElementCount, "the closed panel's children").toBe(0);
      host.querySelector<HTMLButtonElement>("button")?.click();
      flush();
      await heldPartway(panel);
      const { height } = panel.getBoundingClientRect();
      expect(height, "on the way to the content's").toBeGreaterThan(0);
      expect(height, "on the way to the content's").toBeLessThan(100);
      await ended(panel);
      await expect
        .poll(() => panel.getBoundingClientRect().height, { timeout: 5000 })
        .toBeGreaterThanOrEqual(100);
    } finally {
      dispose();
      host.remove();
    }
  });
}

test("a panel mounted on opening grows to the height of an accordion in it whose item is open", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <Accordion keepMounted={false} transitionDuration={400}>
        <Accordion.Item value="outer">
          <Accordion.Control>Outer</Accordion.Control>
          <Accordion.Panel>
            <Accordion defaultValue="inner">
              <Accordion.Item value="inner">
                <Accordion.Control>Inner</Accordion.Control>
                <Accordion.Panel>
                  <div style={{ height: "200px" }}>Inner panel</div>
                </Accordion.Panel>
              </Accordion.Item>
            </Accordion>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    ),
    host,
  );
  try {
    const panel = host.querySelector<HTMLElement>('[role="region"]') as HTMLElement;
    host.querySelector<HTMLButtonElement>("button")?.click();
    flush();
    await expect
      .poll(() => panel.style.getPropertyValue("--accordion-panel-height"), {
        interval: 10,
        timeout: 400,
      })
      .toMatch(/^2[0-9]{2}(?:\.\d+)?px$/);
    await expect
      .poll(() => panel.getBoundingClientRect().height, { timeout: 5000 })
      .toBeGreaterThanOrEqual(200);
  } finally {
    dispose();
    host.remove();
  }
});

test("a panel that the browser opens to show found text is as tall as its content, and follows it", async () => {
  const [height, setHeight] = createSignal(50);
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <Accordion transitionDuration={0}>
        <Accordion.Item value="a">
          <Accordion.Control>A</Accordion.Control>
          <Accordion.Panel>
            <div style={{ height: `${height()}px` }}>Found</div>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    ),
    host,
  );
  try {
    const panel = host.querySelector<HTMLElement>('[role="region"]') as HTMLElement;
    panel.dispatchEvent(new Event("beforematch", { bubbles: true }));
    flush();
    await atRest();
    const before = panel.getBoundingClientRect().height;
    expect(before).toBeGreaterThanOrEqual(50);
    setHeight(150);
    flush();
    expect(panel.getBoundingClientRect().height).toBe(before + 100);
  } finally {
    dispose();
    host.remove();
  }
});

for (const [from, pressFrom] of [
  ["onSettled", (press: () => void) => onSettled(press)],
  [
    "the body of an action",
    (press: () => void) => {
      const run = action(function* () {
        press();
        yield Promise.resolve();
      });
      onSettled(() => {
        queueMicrotask(() => void run());
      });
    },
  ],
  [
    "an effect's apply function",
    (press: () => void) =>
      createEffect(
        () => true,
        () => press(),
      ),
  ],
] as const) {
  test(`a control pressed from ${from} opens its item with no error and no Solid diagnostic`, async () => {
    const diagnostics = openSolidDiagnosticsGate();
    const errors: string[] = [];
    const caught = (event: ErrorEvent | PromiseRejectionEvent) => {
      event.preventDefault();
      errors.push(String("reason" in event ? event.reason : event.error));
    };
    window.addEventListener("error", caught);
    window.addEventListener("unhandledrejection", caught);
    const host = document.createElement("div");
    document.body.append(host);
    const Pressed = () => {
      pressFrom(() => host.querySelector<HTMLButtonElement>("button")?.click());
      return (
        <Accordion>
          <Accordion.Item value="shipping">
            <Accordion.Control>Shipping</Accordion.Control>
            <Accordion.Panel>Shipping panel</Accordion.Panel>
          </Accordion.Item>
        </Accordion>
      );
    };
    const dispose = render(() => <Pressed />, host);
    try {
      await expect
        .poll(() => host.querySelector("button")?.getAttribute("aria-expanded"))
        .toBe("true");
      await atRest();
      expect({ errors, diagnostics: diagnostics.rotateDescribed() }).toEqual({
        errors: [],
        diagnostics: [],
      });
    } finally {
      dispose();
      host.remove();
      window.removeEventListener("error", caught);
      window.removeEventListener("unhandledrejection", caught);
      diagnostics.finish();
    }
  });
}

type OneTickPresses = {
  name: string;
  multiple?: boolean;
  disableCollapse?: boolean;
  open: string[];
  presses: string[];
  calls: (string | null | string[])[];
  expanded: string[];
  kinds: ("a controlled" | "an uncontrolled")[];
};

const pressedInOneTick: OneTickPresses[] = [
  {
    name: "a press on every control opens every item",
    multiple: true,
    open: [],
    presses: ["a", "b", "c"],
    calls: [["a"], ["a", "b"], ["a", "b", "c"]],
    expanded: ["a", "b", "c"],
    kinds: ["an uncontrolled"],
  },
  {
    name: "a press on every control closes every item",
    multiple: true,
    open: ["a", "b", "c"],
    presses: ["a", "b", "c"],
    calls: [["b", "c"], ["c"], []],
    expanded: [],
    kinds: ["an uncontrolled"],
  },
  {
    name: "two presses on one control open and close its item",
    multiple: true,
    open: [],
    presses: ["a", "a"],
    calls: [["a"], []],
    expanded: [],
    kinds: ["an uncontrolled"],
  },
  {
    name: "a press on every control leaves the last item open",
    open: [],
    presses: ["a", "b", "c"],
    calls: ["a", "b", "c"],
    expanded: ["c"],
    kinds: ["an uncontrolled", "a controlled"],
  },
  {
    name: "two presses on one control open and close its item",
    open: [],
    presses: ["a", "a"],
    calls: ["a", null],
    expanded: [],
    kinds: ["an uncontrolled"],
  },
  {
    name: "a press on another control and on the open item's opens that item again",
    open: ["a"],
    presses: ["b", "a"],
    calls: ["b", "a"],
    expanded: ["a"],
    kinds: ["an uncontrolled"],
  },
  {
    name: "two presses on one control leave its item open",
    disableCollapse: true,
    open: [],
    presses: ["a", "a"],
    calls: ["a"],
    expanded: ["a"],
    kinds: ["an uncontrolled", "a controlled"],
  },
  {
    name: "a press on another control and on the open item's opens that item again",
    disableCollapse: true,
    open: ["a"],
    presses: ["b", "a"],
    calls: ["b", "a"],
    expanded: ["a"],
    kinds: ["an uncontrolled"],
  },
];

function threeItems(props: object, host: HTMLElement = document.createElement("div")) {
  document.body.append(host);
  const dispose = render(
    () => (
      <Accordion {...props}>
        {["a", "b", "c"].map((value) => (
          <Accordion.Item value={value}>
            <Accordion.Control>{value}</Accordion.Control>
            <Accordion.Panel>{`Panel ${value}`}</Accordion.Panel>
          </Accordion.Item>
        ))}
      </Accordion>
    ),
    host,
  );
  const controls = () => [...host.querySelectorAll("button")];
  return {
    press: (value: string) =>
      controls()
        .find((control) => control.textContent === value)
        ?.click(),
    expanded: () =>
      controls()
        .filter((control) => control.getAttribute("aria-expanded") === "true")
        .map((control) => control.textContent),
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

for (const { name, multiple = false, disableCollapse = false, ...given } of pressedInOneTick) {
  for (const held of given.kinds) {
    const controlled = held === "a controlled";
    const kind = `${held} accordion${multiple ? " with multiple" : ""}${disableCollapse ? " with disableCollapse" : ""}`;
    test(`in one tick, in ${kind}, ${name}`, async () => {
      const first = multiple ? given.open : (given.open[0] ?? null);
      const [value, setValue] = createSignal<string | null | string[]>(first);
      const calls: unknown[] = [];
      using accordion = threeItems({
        multiple,
        disableCollapse,
        onChange: (next: string | null | string[]) => {
          calls.push(next);
          setValue(next);
        },
        defaultValue: controlled ? undefined : first,
        get value() {
          return controlled ? value() : undefined;
        },
      });
      await atRest();
      expect(accordion.expanded(), "before the presses").toEqual(given.open);

      for (const pressed of given.presses) accordion.press(pressed);
      await atRest();

      expect({ calls, expanded: accordion.expanded() }).toEqual({
        calls: given.calls,
        expanded: given.expanded,
      });
    });
  }
}

test("a controlled accordion whose app refuses a press asks for the next press from the app's value", async () => {
  const calls: unknown[] = [];
  using accordion = threeItems({
    multiple: true,
    value: ["c"],
    onChange: (next: string[]) => calls.push(next),
  });
  for (const pressed of ["a", "b"]) {
    accordion.press(pressed);
    await atRest();
  }
  expect({ calls, expanded: accordion.expanded() }).toEqual({
    calls: [
      ["c", "a"],
      ["c", "b"],
    ],
    expanded: ["c"],
  });
});

test("a click sent to a control in a disabled fieldset opens nothing", async () => {
  const calls: unknown[] = [];
  const fieldset = document.createElement("fieldset");
  fieldset.disabled = true;
  using accordion = threeItems({ onChange: (next: string | null) => calls.push(next) }, fieldset);
  await atRest();
  fieldset
    .querySelector("button")
    ?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  await atRest();
  expect({ calls, expanded: accordion.expanded() }).toEqual({ calls: [], expanded: [] });
});

const pressedByHand = {
  "a click": (control: HTMLElement) => userEvent.click(control),
  Enter: (control: HTMLElement) => {
    control.focus();
    return userEvent.keyboard("{Enter}");
  },
};

for (const [by, press] of Object.entries(pressedByHand)) {
  test(`focus that the app's onChange moves stays where the app put it after ${by} on a control`, async () => {
    const host = document.createElement("div");
    const field = document.createElement("input");
    document.body.append(field);
    try {
      using accordion = threeItems({ onChange: () => field.focus() }, host);
      await press(host.querySelector("button") as HTMLButtonElement);
      await atRest();
      expect({
        focused: document.activeElement === field,
        expanded: accordion.expanded(),
      }).toEqual({ focused: true, expanded: ["a"] });
    } finally {
      field.remove();
    }
  });
}

test("a click that a listener on an ancestor prevents opens nothing", async () => {
  const host = document.createElement("div");
  host.addEventListener("click", (event) => event.preventDefault());
  using accordion = threeItems({}, host);
  await userEvent.click(host.querySelector("button") as HTMLButtonElement);
  await atRest();
  expect(accordion.expanded()).toEqual([]);
});

test("a click that a control's child prevents opens nothing", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <Accordion>
        <Accordion.Item value="shipping">
          <Accordion.Control>
            <b onClick={(event) => event.preventDefault()}>Shipping</b>
          </Accordion.Control>
          <Accordion.Panel>Shipping panel</Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    ),
    host,
  );
  try {
    await userEvent.click(host.querySelector("button b") as HTMLElement);
    await atRest();
    expect(host.querySelector("button")?.getAttribute("aria-expanded")).toBe("false");
  } finally {
    dispose();
    host.remove();
  }
});

function controlledBesideAFetch(props: object, first: string | null | string[]) {
  const [open, setOpen] = createSignal<string | null | string[]>(first);
  const calls: unknown[] = [];
  const host = document.createElement("div");
  const page = () => host.textContent;
  const { load, lands } = heldLoads(page);
  const Fetched = () => {
    const page = createMemo(async () => {
      const shown = open();
      await load();
      return `Page ${JSON.stringify(shown)}`;
    });
    return <output>{page()}</output>;
  };
  const accordion = threeItems({
    ...props,
    get value() {
      return open();
    },
    onChange: (next: string | null | string[]) => {
      calls.push(next);
      setOpen(next);
    },
  });
  const dispose = render(
    () => (
      <Loading fallback="Loading">
        <Fetched />
      </Loading>
    ),
    host,
  );
  return {
    calls,
    setOpen,
    expanded: accordion.expanded,
    press: (value: string) => {
      accordion.press(value);
      flush();
    },
    page,
    lands,
    [Symbol.dispose]() {
      dispose();
      accordion[Symbol.dispose]();
    },
  };
}

test("a controlled accordion opens an item pressed again after the app took back the first press while the item's page was loading", async () => {
  using accordion = controlledBesideAFetch({}, null);
  await accordion.lands("Page null");
  accordion.press("a");
  expect(accordion.page(), "the fetch holds the page").toBe("Page null");
  accordion.setOpen(null);
  flush();
  accordion.press("a");
  await accordion.lands('Page "a"');
  expect({ calls: accordion.calls, expanded: accordion.expanded() }).toEqual({
    calls: ["a", "a"],
    expanded: ["a"],
  });
});

test("a controlled accordion with multiple adds each press to the items the app last opened while their page was loading", async () => {
  using accordion = controlledBesideAFetch({ multiple: true }, ["c"]);
  await accordion.lands('Page ["c"]');
  for (const pressed of ["a", "b", "c"]) accordion.press(pressed);
  expect(accordion.page(), "the fetch holds the page").toBe('Page ["c"]');
  await accordion.lands('Page ["a","b"]');
  expect({ calls: accordion.calls, expanded: accordion.expanded() }).toEqual({
    calls: [
      ["c", "a"],
      ["c", "a", "b"],
      ["a", "b"],
    ],
    expanded: ["a", "b"],
  });
});

type OpenItems = string | null | string[];

function commandedFromOutside(
  options: { multiple?: boolean; defaultValue?: OpenItems; appHolds?: boolean },
  onChange: (value: OpenItems, setValue: (value: OpenItems) => void) => void = () => {},
) {
  const { appHolds = false, defaultValue = null, multiple = false } = options;
  const [value, setValue] = createSignal<OpenItems>(defaultValue);
  const calls: OpenItems[] = [];
  const host = document.createElement("div");
  const { controller, dispose } = createRoot((end) => ({
    dispose: end,
    controller: createAccordion<boolean>({
      multiple,
      defaultValue,
      value: () => (appHolds ? value() : undefined),
      onChange: (next) => {
        calls.push(next);
        if (appHolds) setValue(next);
        onChange(next, controller.setValue);
      },
    }),
  }));
  const accordion = threeItems({ controller }, host);
  return {
    ...accordion,
    calls,
    controller,
    duringThePress: (command: () => void) =>
      host.addEventListener("click", command, { capture: true, once: true }),
    [Symbol.dispose]() {
      accordion[Symbol.dispose]();
      dispose();
    },
  };
}

for (const appHolds of [false, true]) {
  const kind = appHolds ? "whose value the app holds" : "that holds its own value";
  test(`a press on an accordion with a controller ${kind} adds to what a command asked in the same press`, async () => {
    using accordion = commandedFromOutside({ appHolds, multiple: true, defaultValue: ["a"] });
    accordion.duringThePress(() => accordion.controller.expand("b"));
    accordion.press("c");
    await atRest();
    expect(accordion.expanded(), "expand").toEqual(["a", "b", "c"]);
    accordion.duringThePress(accordion.controller.collapseAll);
    accordion.press("c");
    await atRest();
    expect(accordion.expanded(), "collapseAll").toEqual([]);
    accordion.duringThePress(() => accordion.controller.expand("b"));
    accordion.press("b");
    await atRest();
    expect(accordion.expanded(), "the same item").toEqual(["b"]);
    expect(accordion.calls, "onChange").toEqual([["a", "b"], ["a", "b", "c"], [], ["b"]]);
  });

  test(`a press on an accordion of one item with a controller ${kind} opens its item in place of the one a command asked for in the same press`, async () => {
    using accordion = commandedFromOutside({ appHolds, defaultValue: "a" });
    accordion.duringThePress(() => accordion.controller.expand("b"));
    accordion.press("c");
    await atRest();
    expect(accordion.expanded()).toEqual(["c"]);
  });
}

test("the page shows the item that onChange puts back in the tick of a press", async () => {
  using accordion = commandedFromOutside({ defaultValue: "a" }, (next, setValue) => {
    if (next === "b") setValue("a");
  });
  accordion.press("b");
  await atRest();
  expect({ value: accordion.controller.value(), expanded: accordion.expanded() }).toEqual({
    value: "a",
    expanded: ["a"],
  });
});

for (const [who, opensC] of [
  ["a press", async (accordion: { press: (value: string) => void }) => accordion.press("c")],
  [
    "an agent",
    async () => {
      const agent = await createAgent();
      const ref = agent.snapshot().find((each) => each.component === "accordion")?.ref ?? "";
      await agent.act({ steps: [{ ref, action: "open", args: ["c"] }] });
    },
  ],
] as const) {
  test(`${who} keeps the item that a command opened while its page was loading`, async () => {
    const [query, setQuery] = createSignal<OpenItems>([]);
    const host = document.createElement("div");
    const { load, lands } = heldLoads(() => host.textContent);
    const Fetched = () => {
      const page = createMemo(async () => {
        const shown = query();
        await load();
        return `Page ${JSON.stringify(shown)}`;
      });
      return <output>{page()}</output>;
    };
    using accordion = commandedFromOutside({ multiple: true, defaultValue: [] }, setQuery);
    const dispose = render(
      () => (
        <Loading fallback="Loading">
          <Fetched />
        </Loading>
      ),
      host,
    );
    await lands("Page []");
    accordion.controller.expand("b");
    flush();
    expect(host.textContent, "the fetch holds the page").toBe("Page []");
    await opensC(accordion);
    flush();
    await lands('Page ["b","c"]');
    expect(accordion.expanded()).toEqual(["b", "c"]);
    dispose();
  });
}

test("a controlled accordion of one item asks for none when the item it still shows is pressed while the next one's page is loading", async () => {
  using accordion = controlledBesideAFetch({}, "a");
  await accordion.lands('Page "a"');
  accordion.press("b");
  accordion.press("a");
  await accordion.lands("Page null");
  expect({ calls: accordion.calls, expanded: accordion.expanded() }).toEqual({
    calls: ["b", null],
    expanded: [],
  });
});

test("a change of a field in a panel is not told to onChange", () => {
  const heard: unknown[] = [];
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <Accordion defaultValue="shipping" onChange={(value) => heard.push(value)}>
        <Accordion.Item value="shipping">
          <Accordion.Control>Shipping</Accordion.Control>
          <Accordion.Panel>
            <input type="checkbox" />
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    ),
    host,
  );
  host.querySelector("input")?.click();
  flush();
  expect(heard).toEqual([]);
  dispose();
  host.remove();
});

test("with keepMounted={false} a closing panel keeps its content until it has closed", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <Accordion defaultValue="shipping" keepMounted={false} transitionDuration={endsByHand}>
        <Accordion.Item value="shipping">
          <Accordion.Control>Shipping</Accordion.Control>
          <Accordion.Panel>
            <p style={{ height: "80px" }}>Shipping panel</p>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    ),
    host,
  );
  const panel = host.querySelector<HTMLElement>('[role="region"]') as HTMLElement;
  host.querySelector<HTMLButtonElement>("button")?.click();
  flush();
  await heldPartway(panel);
  expect(panel.querySelector("p")?.checkVisibility(), "while it closes").toBe(true);
  await ended(panel);
  await expect.poll(() => panel.querySelector("p"), { message: "once closed" }).toBe(null);
  dispose();
  host.remove();
});
