import { elementOf } from "@ui-sdk/core/observe";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { controlsOutOfReach } from "#/tests/agent-reach.ts";
import { fixtureView, inThePage } from "#/tests/fixture-view.ts";
import type * as Library from "#/src/index.ts";
import { type ComponentName, components } from "#/tests/fixtures.ts";
import { atRest } from "#/tests/moments.ts";

const { AgentFields } = await import("#/dist/agent.jsx");
const { createAgent } = await import("#/dist/headless.js");
const { Link, Pagination, UnstyledButton } = (await import("#/dist/index.js")) as typeof Library;

afterEach(() => {
  vi.unstubAllGlobals();
});

test("the sweep finds a button in a Pagination that nothing tells the agent of", async () => {
  const agent = await createAgent();
  const host = inThePage(() => (
    <AgentFields>
      <Pagination.Root aria-label="Pages" total={9}>
        <Pagination.Next aria-label="Told" />
        <button type="button">Untold</button>
      </Pagination.Root>
    </AgentFields>
  ));
  await atRest();
  expect(controlsOutOfReach(agent, elementOf, host)).toEqual(['<button type="button"></button>']);
});

test.for(components)("an agent sees no UnstyledButton or Link of %s twice", async ([name]) => {
  vi.stubGlobal("__UI_SDK_STRICT__", false);
  const agent = await createAgent();
  inThePage(() => <AgentFields>{fixtureView(name as ComponentName, {})}</AgentFields>);
  await atRest();
  const seen = agent.snapshot();
  const others = seen.map(({ component }) => component).filter((each) => each !== "button");
  const slotsOfButtons = seen
    .filter(({ component }) => component === "button")
    .map(({ ref }) => elementOf(ref))
    .filter(({ classList }) =>
      [UnstyledButton, Link].some(({ classes }) => classList.contains(classes.root)),
    )
    .map((element) => element.getAttribute("data-slot") ?? "");
  expect(
    slotsOfButtons.filter((slot) => others.some((each) => slot.startsWith(`${each}-`))),
    "its primitive tells of it too: leave that out in packages/core/src/pressed-by-agent.ts",
  ).toEqual([]);
});

test.for(components)(
  "an agent sees every control of %s, or its fixture says why not",
  async ([name, { outOfAnAgentsReach }]) => {
    vi.stubGlobal("__UI_SDK_STRICT__", false);
    const agent = await createAgent();
    inThePage(() => <AgentFields>{fixtureView(name as ComponentName, {})}</AgentFields>);
    await atRest();
    const missed = controlsOutOfReach(agent, elementOf, document.body);
    if (outOfAnAgentsReach) {
      expect(
        missed,
        `${name} is in reach now: take outOfAnAgentsReach out of its fixture`,
      ).not.toEqual([]);
    } else {
      expect(missed, "tell the agent of it, or write outOfAnAgentsReach in its fixture").toEqual(
        [],
      );
    }
  },
);
