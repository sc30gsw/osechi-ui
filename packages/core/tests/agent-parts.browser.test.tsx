import { type createComponent, render } from "@solidjs/web";
import { createMemo, createSignal, flush, Loading } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";

const { AgentFields } = await import("#/dist/agent.jsx");
const { createAgent } = await import("#/dist/headless.js");
const {
  Burger,
  Button,
  Link,
  NavLink,
  Pagination,
  Rating,
  Stepper,
  StepperStep,
  Timer,
  TimerControl,
  Tour,
  UnstyledButton,
} = (await import("#/dist/index.js")) as typeof Library;

const open: (() => void)[] = [];

afterEach(() => {
  for (const close of open.splice(0)) close();
});

async function mount(view: () => ReturnType<typeof createComponent>) {
  const host = document.createElement("div");
  document.body.append(host);
  const agent = await createAgent();
  const dispose = render(() => <AgentFields>{view()}</AgentFields>, host);
  open.push(() => {
    dispose();
    host.remove();
  });
  await atRest();
  return {
    host,
    seen: (name: string) => agent.snapshot().find(({ label }) => label === name),
    act: (name: string, action: string, ...args: unknown[]) =>
      agent.act({ steps: [{ ref: name, action, ...(args.length > 0 && { args }) }] }),
  };
}

test.for([
  ["an UnstyledButton", (press: () => void) => <UnstyledButton onClick={press}>Go</UnstyledButton>],
  ["a NavLink", (press: () => void) => <NavLink label="Go" href="#agent" onClick={press} />],
  ["a Burger", (press: () => void) => <Burger aria-label="Go" onClick={press} />],
  [
    "a Link",
    (press: () => void) => (
      <Link href="#agent" onClick={press}>
        Go
      </Link>
    ),
  ],
  [
    "a Button that is a link",
    (press: () => void) => (
      <Button component="a" href="#agent" onClick={press}>
        Go
      </Button>
    ),
  ],
  [
    "a Tour.Beacon",
    (press: () => void) => (
      <>
        <p id="place">Here</p>
        <Tour.Root active stepsCount={1} withOverlay={false} withinPortal={false}>
          <Tour.Beacon aria-label="Go" target="#place" onClick={press} />
        </Tour.Root>
      </>
    ),
  ],
] as const)("an agent presses %s once", async ([, view]) => {
  let pressed = 0;
  let given = 0;
  const probe = await mount(() => (
    <>
      {view(() => {
        pressed += 1;
      })}
      <UnstyledButton
        ref={() => {
          given += 1;
        }}
      >
        Other
      </UnstyledButton>
    </>
  ));
  expect(probe.seen("Go")).toMatchObject({ component: "button", actions: ["press"] });
  expect((await probe.act("Go", "press")).ok).toBe(true);
  expect(pressed).toBe(1);
  expect(given, "the app is given the element once").toBe(1);
});

type Drawn = { readonly ref: () => void; readonly title: string };

test.for([
  ["an UnstyledButton", (given: Drawn) => <UnstyledButton {...given}>Go</UnstyledButton>],
  ["a Link", (given: Drawn) => <Link {...given}>Go</Link>],
  [
    "a Timer.Control",
    (given: Drawn) => (
      <Timer>
        <TimerControl action="start" {...given}>
          Go
        </TimerControl>
      </Timer>
    ),
  ],
] as const)(
  "%s gives the app its element once, however often an attribute changes",
  async ([, Part]) => {
    const given: string[] = [];
    const [title, setTitle] = createSignal("one");
    const { host } = await mount(() => <Part ref={() => given.push("element")} title={title()} />);
    setTitle("two");
    flush();

    expect(host.querySelector('[title="two"]')).not.toBeNull();
    expect(given).toEqual(["element"]);
  },
);

test("an agent presses no button that is disabled", async () => {
  let pressed = 0;
  const probe = await mount(() => (
    <UnstyledButton
      disabled
      onClick={() => {
        pressed += 1;
      }}
    >
      Go
    </UnstyledButton>
  ));
  expect((await probe.act("Go", "press")).ok).toBe(false);
  expect(pressed).toBe(0);
});

test("an agent presses no Button that is a link and is disabled", async () => {
  let pressed = 0;
  const [disabled, setDisabled] = createSignal(true);
  const probe = await mount(() => (
    <Button
      component="a"
      href="#agent"
      disabled={disabled()}
      onClick={() => {
        pressed += 1;
      }}
    >
      Go
    </Button>
  ));
  expect(probe.seen("Go")).toMatchObject({ disabled: true });
  expect((await probe.act("Go", "press")).ok).toBe(false);
  expect(pressed).toBe(0);
  setDisabled(false);
  flush();
  expect((await probe.act("Go", "press")).ok).toBe(true);
  expect(pressed).toBe(1);
});

test("a Button that becomes a link is still one button for an agent", async () => {
  const [component, setComponent] = createSignal<"a" | "button">("button");
  const probe = await mount(() => (
    <Button component={component()} {...(component() === "a" && { href: "#agent" })}>
      Go
    </Button>
  ));
  expect(probe.seen("Go")).toMatchObject({ actions: ["press"] });
  setComponent("a");
  flush();
  await atRest();
  expect(probe.host.querySelector("a")).not.toBeNull();
  expect(probe.seen("Go")).toMatchObject({ actions: ["press"] });
});

test("an agent goes to a step of a Stepper, the first one included", async () => {
  const probe = await mount(() => (
    <Stepper defaultActive={2}>
      <StepperStep label="Cart" />
      <StepperStep label="Address" />
      <StepperStep label="Payment" />
    </Stepper>
  ));
  expect((await probe.act("Cart", "press")).ok).toBe(true);
  await expect
    .poll(() => probe.host.querySelector("[aria-current=step]")?.textContent)
    .toContain("Cart");
});

const currentPage = (host: Element) => host.querySelector("[aria-current=page]")?.textContent;

test("an agent reads the page of a Pagination and turns it with the buttons a person has", async () => {
  const heard: number[] = [];
  let jumped = 0;
  const probe = await mount(() => (
    <>
      <Pagination aria-label="Pages" total={9} onChange={(page) => heard.push(page)} />
      <Pagination aria-label="Off" total={9} defaultValue={7} siblings={0} disabled />
      <Pagination.Root aria-label="Own" total={2}>
        <Pagination.Control
          onClick={() => {
            jumped += 1;
          }}
        >
          Jump
        </Pagination.Control>
      </Pagination.Root>
    </>
  ));
  expect(probe.seen("Pages")).toMatchObject({
    component: "pagination",
    value: "1",
    min: 1,
    max: 9,
    actions: [],
  });
  expect((await probe.act("4", "press")).ok).toBe(true);
  expect(currentPage(probe.host)).toBe("4");
  expect(probe.seen("Pages")).toMatchObject({ value: "4" });
  expect(heard).toEqual([4]);
  expect(probe.seen("Off")).toMatchObject({ disabled: true });
  expect((await probe.act("7", "press")).ok, "a button of the one that is off").toBe(false);
  expect((await probe.act("Jump", "press")).ok).toBe(true);
  expect(jumped).toBe(1);
});

test("an agent follows the links that a Pagination is made of", async () => {
  const followed: (string | null)[] = [];
  const probe = await mount(() => (
    <div
      onClick={(event) => {
        event.preventDefault();
        followed.push((event.target as Element).closest("a")?.getAttribute("href") ?? null);
      }}
    >
      <Pagination total={5} getItemProps={(page) => ({ component: "a", href: `#page-${page}` })} />
    </div>
  ));
  expect((await probe.act("3", "press")).ok).toBe(true);
  expect(followed).toEqual(["#page-3"]);
  expect(currentPage(probe.host)).toBe("3");
});

test("a Pagination whose page is still loading waits inside AgentFields too", async () => {
  const { promise, resolve } = Promise.withResolvers<number>();
  const Loaded = () => {
    const page = createMemo(() => promise);
    return <Pagination aria-label="Pages" total={9} value={page()} />;
  };
  const probe = await mount(() => (
    <Loading fallback="loading">
      <Loaded />
    </Loading>
  ));
  expect(probe.host.textContent).toBe("loading");
  resolve(4);
  await expect.poll(() => currentPage(probe.host)).toBe("4");
  expect(probe.seen("Pages")).toMatchObject({ value: "4", max: 9 });
});

test("an agent rates, in the steps that the Rating has", async () => {
  const heard: number[] = [];
  const probe = await mount(() => (
    <Rating aria-label="Stars" fractions={3} onChange={(rating) => heard.push(rating)} />
  ));
  expect(probe.seen("Stars")).toMatchObject({
    component: "rating",
    value: "0",
    min: 0,
    max: 5,
    actions: ["setValue"],
  });
  expect((await probe.act("Stars", "setValue", 2.3333)).ok).toBe(true);
  expect(heard).toEqual([7 / 3]);
  expect((await probe.act("Stars", "setValue", 2.3333)).ok).toBe(true);
  expect(heard, "the same rating is no change").toEqual([7 / 3]);
  for (const refused of [6, 2.5, -1, "", "five"]) {
    expect((await probe.act("Stars", "setValue", refused)).ok, String(refused)).toBe(false);
  }
  expect((await probe.act("Stars", "setValue", 0)).ok, "nobody can clear it").toBe(false);
  expect(heard).toEqual([7 / 3]);
});

test("an agent clears a Rating that allows it, and is told what the app refuses", async () => {
  const probe = await mount(() => (
    <>
      <Rating aria-label="Clears" defaultValue={3} allowClear />
      <Rating aria-label="Kept" value={2} />
      <Rating aria-label="Read" defaultValue={4} readOnly />
      <Rating aria-label="Off" defaultValue={4} disabled />
      <fieldset disabled>
        <Rating aria-label="In a fieldset" defaultValue={4} />
      </fieldset>
    </>
  ));
  expect((await probe.act("Clears", "setValue", 0)).ok).toBe(true);
  expect(probe.seen("Clears")).toMatchObject({ value: "0" });
  for (const [name, value] of [
    ["Kept", "2"],
    ["Read", "4"],
    ["Off", "4"],
    ["In a fieldset", "4"],
  ] as const) {
    expect((await probe.act(name, "setValue", 1)).ok, name).toBe(false);
    expect(probe.seen(name)?.value, name).toBe(value);
  }
});
