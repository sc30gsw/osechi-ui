import { createComponent, render } from "@solidjs/web";
import { createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";

const { createAgent } = await import("#/dist/headless.js");
const library = (await import("#/dist/index.js")) as typeof Library;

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

test("a controlled Tabs whose app follows the request selects the tab and tells the agent's subscribers", async () => {
  const [value, setValue] = createSignal<string | null>("one");
  const agent = await createAgent();
  const heard: unknown[] = [];
  const stop = agent.subscribe((change) => heard.push(change));
  const probe = mount({
    get value() {
      return value();
    },
    onChange: setValue,
  });
  try {
    await userEvent.click(probe.tab("Two"));
    await Promise.resolve();
    expect(probe.selected()).toBe("Two");
    expect(heard).toMatchObject([{ key: "value", value: "two", label: "requests" }]);
  } finally {
    stop();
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
