import { createComponent, render } from "@solidjs/web";
import { createSignal } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";

const { createAgent } = await import("#/dist/headless.js");
const library = (await import("#/dist/index.js")) as typeof Library;

const sdkChecksItsRequestAfter = 1100;

function tabs(props: Partial<Library.TabsProps>) {
  const given = props as Library.TabsProps;
  Object.defineProperty(given, "children", {
    enumerable: true,
    get() {
      return [
        createComponent(library.Tabs.List, {
          "aria-label": "requests",
          get children() {
            return [
              createComponent(library.Tabs.Tab, { value: "one", children: "One" }),
              createComponent(library.Tabs.Tab, { value: "two", children: "Two" }),
              createComponent(library.Tabs.Tab, {
                value: "three",
                disabled: true,
                children: "Three",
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

function mount(props: Partial<Library.TabsProps>) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(() => tabs(props), host);
  return {
    host,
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

async function sdkDiagnosticsAfter(act: () => Promise<void>): Promise<string[]> {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  try {
    await act();
    await new Promise((resolve) => setTimeout(resolve, sdkChecksItsRequestAfter));
    return warn.mock.calls.map((args) => args.join(" "));
  } finally {
    warn.mockRestore();
  }
}

async function agentSetsValue(value: string | null) {
  const agent = await createAgent();
  const component = agent
    .snapshot()
    .find((entry) => entry.component === "tabs" && entry.label === "requests");
  expect(component).toBeDefined();
  return agent.act({
    steps: [{ ref: component?.ref ?? "", action: "setValue", args: [value] }],
  });
}

test("a controlled Tabs that holds its value raises no SDK diagnostic after a click", async () => {
  const requests: (string | null)[] = [];
  const probe = mount({ value: "one", onChange: (value) => requests.push(value) });
  try {
    const diagnostics = await sdkDiagnosticsAfter(() => userEvent.click(probe.tab("Two")));
    expect(requests).toEqual(["two"]);
    expect(probe.selected()).toBe("One");
    expect(diagnostics).toEqual([]);
  } finally {
    probe.close();
  }
});

test("a controlled Tabs that holds its value raises no SDK diagnostic after an arrow key", async () => {
  const requests: (string | null)[] = [];
  const probe = mount({ value: "one", onChange: (value) => requests.push(value) });
  try {
    probe.tab("One").focus();
    const diagnostics = await sdkDiagnosticsAfter(() => userEvent.keyboard("{ArrowRight}"));
    expect(requests).toEqual(["two"]);
    expect(probe.selected()).toBe("One");
    expect(diagnostics).toEqual([]);
  } finally {
    probe.close();
  }
});

test("a controlled Tabs whose app follows the request selects the tab", async () => {
  const [value, setValue] = createSignal<string | null>("one");
  const probe = mount({
    get value() {
      return value();
    },
    onChange: setValue,
  });
  try {
    const diagnostics = await sdkDiagnosticsAfter(() => userEvent.click(probe.tab("Two")));
    expect(probe.selected()).toBe("Two");
    expect(diagnostics).toEqual([]);
  } finally {
    probe.close();
  }
});

test("a controlled Tabs that holds its value refuses an agent's request without a diagnostic", async () => {
  const requests: (string | null)[] = [];
  const probe = mount({ value: "one", onChange: (value) => requests.push(value) });
  try {
    const diagnostics = await sdkDiagnosticsAfter(async () => {
      const result = await agentSetsValue("two");
      expect(result.ok).toBe(false);
    });
    expect(requests).toEqual(["two"]);
    expect(probe.selected()).toBe("One");
    expect(diagnostics).toEqual([]);
  } finally {
    probe.close();
  }
});

test("an agent cannot deselect Tabs that do not allow deactivation", async () => {
  const requests: (string | null)[] = [];
  const probe = mount({ defaultValue: "one", onChange: (value) => requests.push(value) });
  try {
    const result = await agentSetsValue(null);
    expect(result.ok).toBe(false);
    expect(requests).toEqual([]);
    expect(probe.selected()).toBe("One");
  } finally {
    probe.close();
  }
});

test("an agent can deselect Tabs that allow deactivation", async () => {
  const requests: (string | null)[] = [];
  const probe = mount({
    defaultValue: "one",
    allowTabDeactivation: true,
    onChange: (value) => requests.push(value),
  });
  try {
    const result = await agentSetsValue(null);
    expect(result.ok).toBe(true);
    expect(requests).toEqual([null]);
    expect(probe.selected()).toBeNull();
  } finally {
    probe.close();
  }
});

test("an agent's request for a disabled tab changes nothing", async () => {
  const requests: (string | null)[] = [];
  const probe = mount({ defaultValue: "one", onChange: (value) => requests.push(value) });
  try {
    const result = await agentSetsValue("three");
    expect(result.ok).toBe(false);
    expect(requests).toEqual([]);
    expect(probe.selected()).toBe("One");
  } finally {
    probe.close();
  }
});
