import { afterEach, expect, test, vi } from "vite-plus/test";
import { fixtureView, inThePage } from "#/tests/fixture-view.ts";
import type * as Library from "#/src/index.ts";
import { type ComponentName, components } from "#/tests/fixtures.ts";
import { atRest } from "#/tests/moments.ts";

const { AgentFields } = await import("#/dist/agent.jsx");
const { createAgent } = await import("#/dist/headless.js");
const { checkAgentReach } = await import("#/dist/testing.js");
const { Button, Pagination, TextInput } = (await import("#/dist/index.js")) as typeof Library;

afterEach(() => {
  vi.unstubAllGlobals();
});

test("checkAgentReach lists each control that an agent cannot use, with its label or its text", async () => {
  const agent = await createAgent();
  const host = inThePage(() => (
    <>
      <AgentFields>
        <Button>Told</Button>
      </AgentFields>
      <button type="button">Save it</button>
      <label>
        City <input type="text" name="city" />
      </label>
      <button type="button" data-agent-hidden>
        For a person
      </button>
      <button type="button" hidden>
        Not shown
      </button>
    </>
  ));
  await atRest();
  expect(() => checkAgentReach(agent, host)).toThrow(
    /^Controls that an agent cannot use: 2\.[^\n]*\n- <button type="button"> "Save it"\n- <input type="text" name="city"> "City"$/,
  );
});

test("checkAgentReach reads the whole page, or only what is inside the element it is given", async () => {
  const agent = await createAgent();
  const host = inThePage(() => (
    <>
      <section>Nothing to press</section>
      <button type="button">Anywhere</button>
    </>
  ));
  await atRest();
  expect(() => checkAgentReach(agent)).toThrow('- <button type="button"> "Anywhere"');
  expect(() => checkAgentReach(agent, host.querySelector("section") ?? host)).not.toThrow();
});

test("checkAgentReach says that a page is too long to judge, and blames no control of it", async () => {
  const agent = await createAgent();
  const host = inThePage(() => (
    <AgentFields>
      {Array.from({ length: 130 }, (_, index) => (
        <TextInput label={`Field ${index}`} />
      ))}
    </AgentFields>
  ));
  await atRest();
  expect(() => checkAgentReach(agent, host)).toThrow(/cannot judge this page[^\n]*smaller part/);
});

test("checkAgentReach finds a button in a Pagination that nothing tells the agent of", async () => {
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
  expect(() => checkAgentReach(agent, host)).toThrow(
    /^Controls that an agent cannot use: 1\.[^\n]*\n- <button type="button"> "Untold"$/,
  );
});

test.for(components)(
  "an agent sees every control of %s, or its fixture says why not",
  async ([name, { outOfAnAgentsReach }]) => {
    vi.stubGlobal("__UI_SDK_STRICT__", false);
    const agent = await createAgent();
    inThePage(() => <AgentFields>{fixtureView(name as ComponentName, {})}</AgentFields>);
    await atRest();
    const reach = expect(
      () => checkAgentReach(agent),
      outOfAnAgentsReach
        ? `${name} is in reach now: take outOfAnAgentsReach out of its fixture`
        : "tell the agent of it, or write outOfAnAgentsReach in its fixture",
    );
    if (outOfAnAgentsReach) reach.toThrow("Controls that an agent cannot use");
    else reach.not.toThrow();
  },
);
