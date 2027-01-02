import { elementOf } from "@ui-sdk/core/observe";
import { type JSX, Portal } from "@solidjs/web";
import { Show } from "solid-js";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { fixtureView, inThePage } from "#/tests/fixture-view.ts";
import type * as Library from "#/src/index.ts";
import { type ComponentName, components } from "#/tests/fixtures.ts";
import { atRest } from "#/tests/moments.ts";

const { AgentFields } = await import("#/dist/agent.jsx");
const {
  button,
  createAgent,
  createBehaviour,
  collapsible,
  dialog,
  numberInput,
  radioGroup,
  toolbar,
} = await import("#/dist/ui-sdk.js");
const { checkAgentReach } = await import("#/dist/testing.js");
const {
  Accordion,
  Button,
  Menu,
  Modal,
  Pagination,
  Popover,
  Radio,
  ScrollArea,
  Tabs,
  TextInput,
  Tooltip,
} = (await import("#/dist/index.js")) as typeof Library;

afterEach(() => {
  vi.unstubAllGlobals();
});

test("checkAgentReach lists each control that an agent cannot use, with its label or its text", async () => {
  const agent = createAgent();
  const host = inThePage(() => (
    <>
      <AgentFields>
        <Button>Told</Button>
        <TextInput label="Off" disabled />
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
  const agent = createAgent();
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
  const agent = createAgent();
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

function DialogOfAnApp(props: { children: JSX.Element }) {
  const behaviour = createBehaviour(dialog, () => ({ defaultOpen: true }));
  return (
    <>
      <button type="button" {...behaviour.slot("trigger")}>
        Delete
      </button>
      <Show when={behaviour.present("content")}>
        <Portal>
          <div {...behaviour.slot("content")}>
            <h2 {...behaviour.slot("title")}>Sure?</h2>
            {props.children}
            <button type="button" {...behaviour.slot("close")}>
              Keep it
            </button>
          </div>
        </Portal>
      </Show>
    </>
  );
}

function CollapsibleOfAnApp() {
  const behaviour = createBehaviour(collapsible, () => ({}));
  return (
    <div {...behaviour.slot("root")}>
      <button type="button" {...behaviour.slot("trigger")}>
        More
      </button>
      {plainButton()}
    </div>
  );
}

function RadiosOfAnApp() {
  const behaviour = createBehaviour(radioGroup, () => ({}));
  return (
    <div {...behaviour.slot("group")} aria-label="Who">
      <button type="button" {...behaviour.slot("root", { props: () => ({ value: "ann" }) })}>
        Ann
      </button>
      <button type="button" {...behaviour.slot("root", { props: () => ({ value: "ben" }) })}>
        Ben
      </button>
    </div>
  );
}

function ToolbarOfAnApp() {
  const bar = createBehaviour(toolbar, () => ({}));
  const size = createBehaviour(numberInput, () => ({ defaultValue: 2 }));
  return (
    <div {...bar.slot("root")} aria-label="Format">
      <span {...size.slot("root")}>
        <input aria-label="Size" {...bar.slot("input", { own: () => size.slot("control") })} />
      </span>
    </div>
  );
}

function LinkInAToolbar() {
  const bar = createBehaviour(toolbar, () => ({}));
  return (
    <div {...bar.slot("root")} aria-label="Format">
      <a href="#plain" {...bar.slot("link")}>
        Plain
      </a>
    </div>
  );
}

function OneButtonOfAnApp() {
  const known = createBehaviour(button, () => ({}));
  return (
    <div>
      <button type="button" {...known.slot("root")}>
        Known
      </button>
      <button data-slot="button" type="button">
        Plain
      </button>
    </div>
  );
}

const press = (ref: string, ...args: string[]) => ({ ref, action: "press", args });
const fill = { ref: "Plain", action: "setValue", args: ["typed"] };
const plainButton = () => <button type="button">Plain</button>;
const plainField = () => <input type="text" aria-label="Plain" />;
const plainLink = () => <a href="#plain">Plain</a>;
type Page = {
  where: string;
  page: () => JSX.Element;
  step: { ref: string; action: string; args: (string | number)[] };
  canUse: boolean;
};

test.for<Page>([
  {
    where: "a plain button in a dialog of the app",
    page: () => <DialogOfAnApp>{plainButton()}</DialogOfAnApp>,
    step: press("Sure?", "Plain"),
    canUse: true,
  },
  {
    where: "a plain field in a dialog of the app",
    page: () => <DialogOfAnApp>{plainField()}</DialogOfAnApp>,
    step: fill,
    canUse: false,
  },
  {
    where: "a plain button in a Modal",
    page: () => (
      <Modal opened onClose={() => {}} title="Title">
        {plainButton()}
      </Modal>
    ),
    step: press("dialog", "Plain"),
    canUse: true,
  },
  {
    where: "a plain link in a Modal",
    page: () => (
      <Modal opened onClose={() => {}} title="Title">
        {plainLink()}
      </Modal>
    ),
    step: press("dialog", "Plain"),
    canUse: false,
  },
  {
    where: "a plain button in a Popover",
    page: () => (
      <Popover defaultOpened>
        <Popover.Target>
          <Button>Open</Button>
        </Popover.Target>
        <Popover.Dropdown>{plainButton()}</Popover.Dropdown>
      </Popover>
    ),
    step: press("popover", "Plain"),
    canUse: true,
  },
  {
    where: "an item of a Menu",
    page: () => (
      <Menu defaultOpened>
        <Menu.Target>
          <Button>Open</Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item>Plain</Menu.Item>
        </Menu.Dropdown>
      </Menu>
    ),
    step: press("popover", "Plain"),
    canUse: true,
  },
  {
    where: "a plain button in a panel of Tabs",
    page: () => (
      <Tabs defaultValue="a">
        <Tabs.List aria-label="Tabs">
          <Tabs.Tab value="a">A</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="a">{plainButton()}</Tabs.Panel>
      </Tabs>
    ),
    step: press("tabs", "Plain"),
    canUse: false,
  },
  {
    where: "a plain button in a panel of an Accordion",
    page: () => (
      <Accordion defaultValue="a">
        <Accordion.Item value="a">
          <Accordion.Control>A</Accordion.Control>
          <Accordion.Panel>{plainButton()}</Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="b">
          <Accordion.Control>B</Accordion.Control>
          <Accordion.Panel>Other</Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    ),
    step: press("accordion", "Plain"),
    canUse: false,
  },
  {
    where: "a plain field with the text of the only item of its Accordion",
    page: () => (
      <Accordion defaultValue="a">
        <Accordion.Item value="a">
          <Accordion.Control>Plain</Accordion.Control>
          <Accordion.Panel>
            <textarea aria-label="Plain" />
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    ),
    step: fill,
    canUse: false,
  },
  {
    where: "a plain button that the app names as the SDK names its own",
    page: () => <OneButtonOfAnApp />,
    step: press("Plain"),
    canUse: false,
  },
  {
    where: "a plain button beside the trigger of a closed collapsible",
    page: () => <CollapsibleOfAnApp />,
    step: press("Plain"),
    canUse: true,
  },
  {
    where: "the radios of a group that the app makes",
    page: () => <RadiosOfAnApp />,
    step: { ref: "Who", action: "setValue", args: ["Ann"] },
    canUse: true,
  },
  {
    where: "a number field that is a part of a toolbar too",
    page: () => <ToolbarOfAnApp />,
    step: { ref: "Size", action: "setValue", args: [5] },
    canUse: true,
  },
  {
    where: "a link of a toolbar",
    page: () => <LinkInAToolbar />,
    step: press("Plain"),
    canUse: false,
  },
  {
    where: "a plain field in a Radio.Group",
    page: () => (
      <Radio.Group label="Why">
        <Radio value="other" label="Other" />
        {plainField()}
      </Radio.Group>
    ),
    step: fill,
    canUse: false,
  },
  {
    where: "a plain button in a ScrollArea",
    page: () => (
      <ScrollArea h={40} viewportProps={{ "aria-label": "List" }}>
        <div style={{ height: "200px" }}>{plainButton()}</div>
      </ScrollArea>
    ),
    step: press("Plain"),
    canUse: false,
  },
  {
    where: "a plain button with a Tooltip",
    page: () => <Tooltip label="Hint">{plainButton()}</Tooltip>,
    step: press("Plain"),
    canUse: true,
  },
  {
    where: "a plain link with a Tooltip",
    page: () => <Tooltip label="Hint">{plainLink()}</Tooltip>,
    step: press("Plain"),
    canUse: true,
  },
  {
    where: "a plain field with a Tooltip",
    page: () => <Tooltip label="Hint">{plainField()}</Tooltip>,
    step: fill,
    canUse: false,
  },
])(
  "checkAgentReach says of $where what the agent finds when it tries",
  async ({ page, step, canUse }) => {
    const agent = createAgent();
    inThePage(() => <AgentFields>{page()}</AgentFields>);
    await atRest();
    const check = expect(() => checkAgentReach(agent));
    if (canUse) check.not.toThrow();
    else check.toThrow(/^Controls that an agent cannot use: 1\..*\n- <[^\n]*Plain[^\n]*$/);
    expect((await agent.act({ steps: [step] })).ok).toBe(canUse);
  },
);

test("checkAgentReach finds a button in a Pagination that nothing tells the agent of", async () => {
  const agent = createAgent();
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

test.for(components)("an agent sees the button that opens %s once", async ([name]) => {
  vi.stubGlobal("__UI_SDK_STRICT__", false);
  const agent = createAgent();
  inThePage(() => <AgentFields>{fixtureView(name as ComponentName, {})}</AgentFields>);
  await atRest();
  const toldAsButtons = agent
    .snapshot()
    .filter(({ component }) => component === "button")
    .map(({ ref }) => elementOf(ref).getAttribute("data-slot"));
  expect(toldAsButtons).not.toContain("collapsible-trigger");
});

test.for(components)(
  "an agent sees every control of %s, or its fixture says why not",
  async ([name, { outOfAnAgentsReach }]) => {
    vi.stubGlobal("__UI_SDK_STRICT__", false);
    const agent = createAgent();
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
