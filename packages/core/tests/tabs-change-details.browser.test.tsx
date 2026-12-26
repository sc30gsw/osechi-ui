import { createComponent, render } from "@solidjs/web";
import { createSignal } from "solid-js";
import { expect, onTestFinished, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";

const { createAgent } = await import("#/dist/headless.js");
const library = (await import("#/dist/index.js")) as typeof Library;

type TabAttributes = Partial<Record<string, Partial<Library.TabsTabProps>>>;
type Heard = [value: string | null, details: Library.TabsChangeDetails];

function tabs(props: Partial<Library.TabsProps>, attributes: TabAttributes = {}) {
  const given = props as Library.TabsProps;
  Object.defineProperty(given, "children", {
    enumerable: true,
    get() {
      return [
        createComponent(library.Tabs.List, {
          "aria-label": "changes",
          get children() {
            return [
              createComponent(library.Tabs.Tab, {
                value: "one",
                children: "One",
                ...attributes["one"],
              }),
              createComponent(library.Tabs.Tab, {
                value: "two",
                children: "Two",
                ...attributes["two"],
              }),
              createComponent(library.Tabs.Tab, {
                value: "three",
                children: "Three",
                ...attributes["three"],
              }),
            ];
          },
        }),
        createComponent(library.Tabs.Panel, { value: "one", children: "One panel" }),
        createComponent(library.Tabs.Panel, { value: "two", children: "Two panel" }),
        createComponent(library.Tabs.Panel, { value: "three", children: "Three panel" }),
      ];
    },
  });
  return createComponent(library.Tabs, given);
}

function mount(props: Partial<Library.TabsProps>, attributes: TabAttributes = {}) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(() => tabs(props, attributes), host);
  return {
    tab: (name: string) =>
      [...host.querySelectorAll<HTMLElement>('[role="tab"]')].find(
        (element) => element.textContent === name,
      ) as HTMLElement,
    selected: () => host.querySelector('[role="tab"][aria-selected="true"]')?.textContent ?? null,
    close: () => {
      dispose();
      host.remove();
    },
  };
}

function recorder() {
  const heard: Heard[] = [];
  return {
    heard,
    onChange: (value: string | null, details: Library.TabsChangeDetails) => {
      heard.push([value, details]);
    },
  };
}

const facts = ([value, { reason, source }]: Heard) => ({ value, reason, source });

test("a press on another tab reports item-press from the mouse", async () => {
  const { heard, onChange } = recorder();
  const probe = mount({ defaultValue: "one", onChange });
  try {
    await userEvent.click(probe.tab("Two"));
    expect(heard.map(facts)).toEqual([{ value: "two", reason: "item-press", source: "mouse" }]);
  } finally {
    probe.close();
  }
});

test("an arrow key reports list-navigation from the keyboard", async () => {
  const { heard, onChange } = recorder();
  const probe = mount({ defaultValue: "one", onChange });
  try {
    probe.tab("One").focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(heard.map(facts)).toEqual([
      { value: "two", reason: "list-navigation", source: "keyboard" },
    ]);
  } finally {
    probe.close();
  }
});

test("an arrow key that steps over a disabled tab reports list-navigation from the keyboard", async () => {
  const { heard, onChange } = recorder();
  const probe = mount({ defaultValue: "one", onChange }, { two: { disabled: true } });
  try {
    probe.tab("One").focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(heard.map(facts)).toEqual([
      { value: "three", reason: "list-navigation", source: "keyboard" },
    ]);
  } finally {
    probe.close();
  }
});

test("an arrow key with no tab to move to and Home on the tab it then leaves unselected report list-navigation from the keyboard", async () => {
  const { heard, onChange } = recorder();
  const probe = mount({ defaultValue: "one", allowTabDeactivation: true, loop: false, onChange });
  try {
    probe.tab("One").focus();
    await userEvent.keyboard("{ArrowLeft}{Home}");
    expect(heard.map(facts)).toEqual([
      { value: null, reason: "list-navigation", source: "keyboard" },
      { value: "one", reason: "list-navigation", source: "keyboard" },
    ]);
    expect(probe.selected()).toBe("One");
  } finally {
    probe.close();
  }
});

test("a key that leaves focus on a tab the app marks aria-disabled asks for nothing", async () => {
  const { heard, onChange } = recorder();
  const probe = mount(
    { defaultValue: "one", loop: false, onChange },
    { three: { "aria-disabled": "true" } },
  );
  try {
    probe.tab("Three").focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(probe.tab("Three"));
    expect(heard).toEqual([]);
    expect(probe.selected()).toBe("One");
  } finally {
    probe.close();
  }
});

test("where the browser has no checkVisibility, the keys still move and select, and skip a hidden tab", async () => {
  const method = Object.getOwnPropertyDescriptor(Element.prototype, "checkVisibility");
  if (method === undefined) throw new Error("This engine has no checkVisibility to take away.");
  const { heard, onChange } = recorder();
  const probe = mount({ defaultValue: "one", onChange }, { two: { hidden: true } });
  Reflect.deleteProperty(Element.prototype, "checkVisibility");
  try {
    probe.tab("One").focus();
    await userEvent.keyboard("{ArrowRight}{Home}{End}{ArrowLeft}");
    expect(heard.map(([value]) => value)).toEqual(["three", "one", "three", "one"]);
    expect(probe.selected()).toBe("One");
  } finally {
    Object.defineProperty(Element.prototype, "checkVisibility", method);
    probe.close();
  }
});

test("Enter on a focused tab, without activation by the keyboard, reports item-press from the keyboard", async () => {
  const { heard, onChange } = recorder();
  const probe = mount({ defaultValue: "one", activateTabWithKeyboard: false, onChange });
  try {
    probe.tab("One").focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(heard).toEqual([]);
    await userEvent.keyboard("{Enter}");
    expect(heard.map(facts)).toEqual([{ value: "two", reason: "item-press", source: "keyboard" }]);
  } finally {
    probe.close();
  }
});

test("a click that deselects the tab reports item-press from the mouse, and Space from the keyboard", async () => {
  const { heard, onChange } = recorder();
  const probe = mount({ defaultValue: "one", allowTabDeactivation: true, onChange });
  try {
    await userEvent.click(probe.tab("One"));
    expect(heard.map(facts)).toEqual([{ value: null, reason: "item-press", source: "mouse" }]);
    await userEvent.click(probe.tab("Two"));
    heard.length = 0;
    probe.tab("Two").focus();
    await userEvent.keyboard(" ");
    expect(heard.map(facts)).toEqual([{ value: null, reason: "item-press", source: "keyboard" }]);
  } finally {
    probe.close();
  }
});

test("an agent's change reports imperative from the agent", async () => {
  const { heard, onChange } = recorder();
  const probe = mount({ defaultValue: "one", onChange });
  try {
    const agent = await createAgent();
    const component = agent
      .snapshot()
      .find((entry) => entry.component === "tabs" && entry.label === "changes");
    const result = await agent.act({
      steps: [{ ref: component?.ref ?? "", action: "setValue", args: ["three"] }],
    });
    expect(result.ok).toBe(true);
    expect(heard.map(facts)).toEqual([{ value: "three", reason: "imperative", source: "agent" }]);
  } finally {
    probe.close();
  }
});

test("a handler that takes only the value still hears it", async () => {
  const heard: (string | null)[] = [];
  const probe = mount({ defaultValue: "one", onChange: (value) => heard.push(value) });
  try {
    await userEvent.click(probe.tab("Two"));
    expect(heard).toEqual(["two"]);
    expect(probe.selected()).toBe("Two");
  } finally {
    probe.close();
  }
});

test("cancel keeps an uncontrolled Tabs on its tab, and a later press still selects", async () => {
  let cancels = true;
  const heard: (string | null)[] = [];
  const probe = mount({
    defaultValue: "one",
    onChange: (value, details) => {
      heard.push(value);
      if (cancels) details.cancel();
    },
  });
  try {
    await userEvent.click(probe.tab("Two"));
    await Promise.resolve();
    expect(heard).toEqual(["two"]);
    expect(probe.selected()).toBe("One");
    expect(probe.tab("One").tabIndex, "One while Two has focus").toBe(-1);
    expect(probe.tab("Two").tabIndex, "Two while it has focus").toBe(0);
    probe.tab("Two").blur();
    await expect.poll(() => probe.tab("One").tabIndex, { message: "One once focus left" }).toBe(0);
    expect(probe.tab("Two").tabIndex, "Two once focus left").toBe(-1);
    cancels = false;
    await userEvent.click(probe.tab("Two"));
    expect(heard).toEqual(["two", "two"]);
    expect(probe.selected()).toBe("Two");
  } finally {
    probe.close();
  }
});

test("a cancelled request keeps an accepted one made in the same tick", async () => {
  const probe = mount({
    defaultValue: "one",
    onChange: (value, details) => {
      if (value === "three") details.cancel();
    },
  });
  try {
    probe.tab("Two").click();
    probe.tab("Three").click();
    await Promise.resolve();
    expect(probe.selected()).toBe("Two");
  } finally {
    probe.close();
  }
});

test("a request made inside onChange wins over the one that is being heard", async () => {
  const probe = mount({
    defaultValue: "one",
    onChange: (value) => {
      if (value === "two") probe.tab("Three").click();
    },
  });
  try {
    await userEvent.click(probe.tab("Two"));
    await Promise.resolve();
    expect(probe.selected()).toBe("Three");
  } finally {
    probe.close();
  }
});

test("a cancel of an arrow key keeps the selection and tells onChange once", async () => {
  const heard: (string | null)[] = [];
  const probe = mount({
    defaultValue: "one",
    onChange: (value, details) => {
      heard.push(value);
      details.cancel();
    },
  });
  try {
    probe.tab("One").focus();
    await userEvent.keyboard("{ArrowRight}");
    await Promise.resolve();
    expect(heard).toEqual(["two"]);
    expect(probe.selected()).toBe("One");
  } finally {
    probe.close();
  }
});

test("a controlled Tabs that cancels holds its value and raises no warning of the behaviour layer", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  onTestFinished(() => void vi.useRealTimers());
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const heard: (string | null)[] = [];
  const probe = mount({
    value: "one",
    onChange: (value, details) => {
      heard.push(value);
      details.cancel();
    },
  });
  try {
    vi.stubGlobal("__UI_SDK_STRICT__", false);
    await userEvent.click(probe.tab("Two"));
    await vi.advanceTimersByTimeAsync(1100);
    expect(heard).toEqual(["two"]);
    expect(probe.selected()).toBe("One");
    expect(warn.mock.calls).toEqual([]);
  } finally {
    vi.unstubAllGlobals();
    warn.mockRestore();
    probe.close();
  }
});

test("a controlled Tabs whose app follows the request selects the tab without cancelling", async () => {
  const [value, setValue] = createSignal<string | null>("one");
  const heard: Heard[] = [];
  const probe = mount({
    get value() {
      return value();
    },
    onChange: (next, details) => {
      heard.push([next, details]);
      setValue(next);
    },
  });
  try {
    await userEvent.click(probe.tab("Two"));
    await Promise.resolve();
    expect(probe.selected()).toBe("Two");
    expect(heard.map(facts)).toEqual([{ value: "two", reason: "item-press", source: "mouse" }]);
  } finally {
    probe.close();
  }
});
