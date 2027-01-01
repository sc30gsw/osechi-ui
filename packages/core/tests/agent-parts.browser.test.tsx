import { type createComponent, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";

const { AgentFields } = await import("#/dist/agent.jsx");
const { createAgent } = await import("#/dist/headless.js");
const { Burger, Button, Link, NavLink, Pagination, Rating, Stepper, StepperStep, UnstyledButton } =
  (await import("#/dist/index.js")) as typeof Library;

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

test("a Pagination is one field of page numbers for an agent", async () => {
  const heard: number[] = [];
  const probe = await mount(() => (
    <Pagination aria-label="Pages" total={9} onChange={(page) => heard.push(page)} />
  ));
  expect(probe.seen("Pages")).toMatchObject({
    component: "pagination",
    value: "1",
    min: 1,
    max: 9,
    actions: ["setValue"],
  });
  expect(probe.seen("4"), "its buttons are not told one by one").toBeUndefined();

  expect((await probe.act("Pages", "setValue", 4)).ok).toBe(true);
  expect(currentPage(probe.host)).toBe("4");
  expect(probe.seen("Pages")).toMatchObject({ value: "4" });
  for (const refused of [0, 10, 2.5, "", "last"]) {
    expect((await probe.act("Pages", "setValue", refused)).ok, String(refused)).toBe(false);
  }
  expect(currentPage(probe.host)).toBe("4");
  expect(heard).toEqual([4]);
});

test("an agent is told when the app keeps its page, and turns none of a disabled Pagination", async () => {
  const probe = await mount(() => (
    <>
      <Pagination aria-label="Kept" total={5} value={2} />
      <Pagination aria-label="Off" total={5} disabled />
    </>
  ));
  expect((await probe.act("Kept", "setValue", 3)).ok).toBe(false);
  expect(probe.seen("Kept")).toMatchObject({ value: "2" });
  expect((await probe.act("Off", "setValue", 3)).ok).toBe(false);
  expect(probe.seen("Off")).toMatchObject({ disabled: true });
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
    </>
  ));
  expect((await probe.act("Clears", "setValue", 0)).ok).toBe(true);
  expect(probe.seen("Clears")).toMatchObject({ value: "0" });
  for (const [name, value] of [
    ["Kept", "2"],
    ["Read", "4"],
    ["Off", "4"],
  ] as const) {
    expect((await probe.act(name, "setValue", 1)).ok, name).toBe(false);
    expect(probe.seen(name)?.value, name).toBe(value);
  }
});
