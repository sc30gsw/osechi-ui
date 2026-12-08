import { createComponent, render } from "@solidjs/web";
import { createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { createAgent } = await import("#/dist/headless.js");
const library = (await import("#/dist/index.js")) as typeof Library;

function tabsProbe(onChange: (value: string | null) => void, controlled?: () => string | null) {
  const props: Library.TabsProps = {
    onChange,
    get children() {
      return [
        createComponent(library.Tabs.List, {
          "aria-label": "agent probe",
          get children() {
            return [
              createComponent(library.Tabs.Tab, { value: "one", children: "One" }),
              createComponent(library.Tabs.Tab, { value: "two", children: "Two" }),
              createComponent(library.Tabs.Tab, { value: "three", children: "Three" }),
            ];
          },
        }),
        createComponent(library.Tabs.Panel, { value: "one", children: "One panel" }),
        createComponent(library.Tabs.Panel, { value: "two", children: "Two panel" }),
        createComponent(library.Tabs.Panel, { value: "three", children: "Three panel" }),
      ];
    },
  };
  if (controlled === undefined) props.defaultValue = "one";
  else Object.defineProperty(props, "value", { enumerable: true, get: controlled });
  return createComponent(library.Tabs, props);
}

async function mount(agentBeforeRender: boolean) {
  const host = document.createElement("div");
  document.body.append(host);
  const changes: (string | null)[] = [];
  const agent = agentBeforeRender ? await createAgent() : undefined;
  const dispose = render(() => tabsProbe((value) => changes.push(value)), host);
  return {
    host,
    changes,
    agent: agent ?? (await createAgent()),
    close: () => {
      dispose();
      host.remove();
    },
  };
}

for (const agentBeforeRender of [true, false]) {
  test(`an agent ${agentBeforeRender ? "created before" : "created after"} render sees and operates Osechi Tabs`, async () => {
    const probe = await mount(agentBeforeRender);
    try {
      const component = probe.agent.snapshot().find((entry) => entry.component === "tabs");
      expect(component).toMatchObject({ value: "one", actions: ["setValue"] });
      expect(component?.items).toEqual([
        { value: "one", label: "One" },
        { value: "two", label: "Two" },
        { value: "three", label: "Three" },
      ]);

      const result = await probe.agent.act({
        steps: [{ ref: component?.ref ?? "", action: "setValue", args: ["three"] }],
      });

      expect(result.error).toBeUndefined();
      expect(result.ok).toBe(true);
      expect(probe.changes).toEqual(["three"]);
      expect(probe.host.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toBe(
        "Three",
      );
      expect(probe.host.textContent).toContain("Three panel");
      expect(result.steps[0]?.changes).toEqual([
        { component: "tabs", label: "agent probe", key: "value", value: "three" },
      ]);
    } finally {
      probe.close();
    }
  });
}

test("an agent operates a controlled Osechi Tabs through its onChange contract", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  const agent = await createAgent();
  const changes: (string | null)[] = [];
  const [value, setValue] = createSignal<string | null>("one");
  const dispose = render(
    () =>
      tabsProbe((next) => {
        changes.push(next);
        setValue(next);
      }, value),
    host,
  );
  try {
    const component = agent.snapshot().find((entry) => entry.component === "tabs");
    const result = await agent.act({
      steps: [{ ref: component?.ref ?? "", action: "setValue", args: ["two"] }],
    });

    expect(result.ok).toBe(true);
    expect(changes).toEqual(["two"]);
    expect(value()).toBe("two");
    expect(host.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toBe("Two");
  } finally {
    dispose();
    host.remove();
  }
});

test("data-agent-hidden keeps Osechi Tabs out of the agent snapshot", async () => {
  const host = document.createElement("div");
  host.setAttribute("data-agent-hidden", "");
  document.body.append(host);
  const agent = await createAgent();
  const dispose = render(() => tabsProbe(() => undefined), host);
  try {
    expect(
      agent.snapshot().filter((entry) => entry.component === "tabs" && entry.offPage !== true),
    ).toEqual([]);
  } finally {
    dispose();
    host.remove();
  }
});

test("data-agent-confirm refuses an unapproved agent step before it changes Osechi Tabs", async () => {
  const host = document.createElement("div");
  host.setAttribute("data-agent-confirm", "change the tab");
  document.body.append(host);
  const agent = await createAgent();
  const changes: (string | null)[] = [];
  const dispose = render(() => tabsProbe((value) => changes.push(value)), host);
  try {
    const component = agent
      .snapshot()
      .find((entry) => entry.component === "tabs" && entry.offPage !== true);
    expect(component).toMatchObject({ confirm: "change the tab" });
    const result = await agent.act({
      steps: [{ ref: component?.ref ?? "", action: "setValue", args: ["two"] }],
    });

    expect(result.ok).toBe(false);
    expect(result.error?.message).toBe(
      'Needs a person: "change the tab". Ask them to make this change themselves.',
    );
    expect(changes).toEqual([]);
    expect(host.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toBe("One");
  } finally {
    dispose();
    host.remove();
  }
});

test("an allow callback can approve a confirmed agent step with its evidence", async () => {
  const host = document.createElement("div");
  host.setAttribute("data-agent-confirm", "change the tab");
  document.body.append(host);
  const steps: unknown[] = [];
  const agent = await createAgent({
    allow: (step) => {
      steps.push(step);
      return step.confirm === "change the tab";
    },
  });
  const changes: (string | null)[] = [];
  const dispose = render(() => tabsProbe((value) => changes.push(value)), host);
  try {
    const component = agent
      .snapshot()
      .find((entry) => entry.component === "tabs" && entry.offPage !== true);
    const result = await agent.act({
      steps: [{ ref: component?.ref ?? "", action: "setValue", args: ["two"] }],
    });

    expect(result.ok).toBe(true);
    expect(steps).toEqual([
      {
        ref: component?.ref,
        component: "tabs",
        label: "agent probe",
        action: "setValue",
        args: ["two"],
        confirm: "change the tab",
      },
    ]);
    expect(changes).toEqual(["two"]);
    expect(host.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toBe("Two");
  } finally {
    dispose();
    host.remove();
  }
});
