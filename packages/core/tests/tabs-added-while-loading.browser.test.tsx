import { render } from "@solidjs/web";
import { createMemo, createSignal, Loading, Show } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { createAgent } = await import("#/dist/headless.js");
const { Tabs } = (await import("#/dist/index.js")) as typeof Library;

const added = ["a tab", "a panel", "a tab and its panel"] as const;
const ways = ["a press", "an arrow key", "an agent"] as const;

type Scene = {
  readonly adds: (typeof added)[number];
  readonly controlled: boolean;
  readonly keepMounted: boolean;
  readonly id: string | undefined;
};

const states = [true, false].flatMap((controlled) =>
  [true, false].flatMap((keepMounted) =>
    ["owned", undefined].map((id) => ({ controlled, keepMounted, id })),
  ),
);

const scenes: readonly Scene[] = added.flatMap((adds) =>
  states.map((state) => ({ adds, ...state })),
);

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

function mount({ adds, controlled, keepMounted, id }: Scene) {
  const host = document.createElement("div");
  document.body.append(host);
  const [value, setValue] = createSignal<string | null>("one");
  const [grown, setGrown] = createSignal(false);
  const [user, setUser] = createSignal("Aki");
  const load = Promise.withResolvers<string>();
  const changes: Array<string | null> = [];
  const mode = controlled
    ? {
        get value() {
          return value();
        },
      }
    : { defaultValue: "one" };
  const dispose = render(() => {
    const name = createMemo(() => (user() === "Aki" ? Promise.resolve("Aki") : load.promise));
    return (
      <Tabs
        {...mode}
        id={id}
        keepMounted={keepMounted}
        onChange={(next) => {
          changes.push(next);
          setValue(next);
        }}
      >
        <Tabs.List aria-label="people">
          <Tabs.Tab value="one">One</Tabs.Tab>
          <Tabs.Tab value="two">Two</Tabs.Tab>
          <Show when={grown() && adds !== "a panel"}>
            <Tabs.Tab value="three">Three</Tabs.Tab>
          </Show>
        </Tabs.List>
        <Tabs.Panel value="one">
          <Loading fallback="Loading">{name()}</Loading>
        </Tabs.Panel>
        <Tabs.Panel value="two">Second</Tabs.Panel>
        <Show when={grown() && adds !== "a tab"}>
          <Tabs.Panel value="three">
            <Loading fallback="Loading">{`Third of ${name()}`}</Loading>
          </Tabs.Panel>
        </Show>
      </Tabs>
    );
  }, host);
  const tab = (name: string) =>
    [...host.querySelectorAll<HTMLElement>('[role="tab"]')].find(
      (element) => element.textContent === name,
    );
  const shown = () => ({
    selected: [...host.querySelectorAll('[role="tab"][aria-selected="true"]')].map(
      (element) => element.textContent,
    ),
    panels: [...host.querySelectorAll('[role="tabpanel"]')]
      .filter((element) => element.checkVisibility())
      .map((element) => element.textContent),
  });
  return {
    tab,
    shown,
    changes,
    loaded: () => load.resolve("Bea"),
    async growAndLoad() {
      setGrown(true);
      await Promise.resolve();
      setUser("Bea");
    },
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

const screenSettles = () => new Promise((resolve) => setTimeout(resolve, 50));

const first = { selected: ["One"], panels: ["Aki"] };
const second = { selected: ["Two"], panels: ["Second"] };

async function selectSecond(way: (typeof ways)[number], page: ReturnType<typeof mount>) {
  if (way === "a press") {
    page.tab("Two")?.click();
    return;
  }
  if (way === "an arrow key") {
    page.tab("One")?.focus();
    await userEvent.keyboard("{ArrowRight}");
    return;
  }
  const agent = await createAgent();
  const entry = agent.snapshot().findLast((each) => each.component === "tabs");
  if (entry === undefined) throw new Error("the agent's snapshot has no tabs.");
  await agent.act({ steps: [{ ref: entry.ref, action: "setValue", args: ["two"] }] });
}

async function selectsAtOnce(scene: Scene, way: (typeof ways)[number]) {
  using page = mount(scene);
  await expect.poll(page.shown).toEqual(first);
  await screenSettles();
  await page.growAndLoad();
  await screenSettles();
  await selectSecond(way, page);
  await expect.poll(page.shown, { timeout: 1000 }).toEqual(second);
  expect(page.changes).toEqual(["two"]);
  page.loaded();
  await screenSettles();
  expect(page.shown()).toEqual(second);
  if (scene.adds !== "a tab and its panel") return;
  page.tab("Three")?.click();
  await expect.poll(page.shown).toEqual({ selected: ["Three"], panels: ["Third of Bea"] });
  expect(page.changes).toEqual(["two", "three"]);
}

test.for(scenes)(
  "a press selects its tab at once while a load holds the page that added $adds a microtask before, controlled $controlled, keepMounted $keepMounted, id $id",
  (scene) => selectsAtOnce(scene, "a press"),
);

test.for(ways.slice(1).flatMap((way) => [true, false].map((controlled) => ({ way, controlled }))))(
  "$way selects a tab at once while a load holds the page that added a tab and its panel a microtask before, controlled $controlled",
  ({ way, controlled }) =>
    selectsAtOnce({ adds: "a tab and its panel", controlled, keepMounted: true, id: "owned" }, way),
);

test("two Tabs that hand one id over keep every id on the page unique", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  const [isFirst, setIsFirst] = createSignal(true);
  const People = (props: { id: string | undefined }) => (
    <Tabs id={props.id} defaultValue="one">
      <Tabs.List aria-label="people">
        <Tabs.Tab value="one">One</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="one">First</Tabs.Panel>
    </Tabs>
  );
  const dispose = render(
    () => (
      <>
        <People id={isFirst() ? "team" : undefined} />
        <People id={isFirst() ? undefined : "team"} />
      </>
    ),
    host,
  );
  const tabs = () => [...host.querySelectorAll('[role="tab"]')];
  const panels = () => [...host.querySelectorAll('[role="tabpanel"]')];
  try {
    for (const first of [false, true]) {
      setIsFirst(first);
      await expect.poll(() => tabs()[first ? 0 : 1]?.id).toBe("team-tab-one");
      const ids = [...host.querySelectorAll("[id]")].map((element) => element.id);
      expect(new Set(ids).size).toBe(ids.length);
      await expect
        .poll(() => tabs().map((element) => element.getAttribute("aria-controls")))
        .toEqual(panels().map((element) => element.id));
      expect(panels().map((element) => element.getAttribute("aria-labelledby"))).toEqual(
        tabs().map((element) => element.id),
      );
    }
  } finally {
    dispose();
    host.remove();
  }
});
