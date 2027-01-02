import { type createComponent, render } from "@solidjs/web";
import { createMemo, createSignal, flush, Loading } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";

const { AgentFields } = await import("#/dist/agent.jsx");
const { createAgent } = await import("#/dist/headless.js");
const {
  AlphaSlider,
  AngleSlider,
  Burger,
  Button,
  ColorPicker,
  ColorSwatch,
  CompareSlider,
  HueSlider,
  ImageCropper,
  Link,
  NavLink,
  Pagination,
  RangeSlider,
  Rating,
  Slider,
  Stepper,
  StepperStep,
  Timer,
  TimerControl,
  UnstyledButton,
} = (await import("#/dist/index.js")) as typeof Library;

const dot = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"/>';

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

test("an agent moves a Slider as a key does, and is told the nearest value", async () => {
  const heard: [name: string, value: number][] = [];
  const probe = await mount(() => (
    <Slider
      aria-label="Volume"
      min={10}
      max={60}
      step={5}
      defaultValue={20}
      onChange={(value) => heard.push(["change", value])}
      onChangeEnd={(value) => heard.push(["end", value])}
    />
  ));
  expect(probe.seen("Volume")).toMatchObject({
    component: "slider",
    value: "20",
    min: 10,
    max: 60,
    actions: ["setValue"],
  });
  expect((await probe.act("Volume", "setValue", 45)).ok).toBe(true);
  expect(heard).toEqual([
    ["change", 45],
    ["end", 45],
  ]);
  const off = await probe.act("Volume", "setValue", 42);
  expect(off.ok).toBe(false);
  expect(JSON.stringify(off)).toContain("The nearest value is 40.");
  for (const refused of [5, 65, "", "loud"]) {
    expect((await probe.act("Volume", "setValue", refused)).ok, String(refused)).toBe(false);
  }
  expect((await probe.act("Volume", "setValue", 45)).ok).toBe(true);
  expect(heard, "nothing else was heard").toHaveLength(2);
  expect(probe.host.querySelector('[role="slider"]')?.getAttribute("aria-valuenow")).toBe("45");
});

test("an agent moves each thumb of a RangeSlider, within what the other allows", async () => {
  const heard: (readonly [number, number])[] = [];
  const probe = await mount(() => (
    <RangeSlider
      thumbFromLabel="Lowest"
      thumbToLabel="Highest"
      defaultValue={[20, 60]}
      minRange={10}
      pushOnOverlap={false}
      onChange={(pair) => heard.push(pair)}
    />
  ));
  expect((await probe.act("Lowest", "setValue", 30)).ok).toBe(true);
  expect((await probe.act("Highest", "setValue", 90)).ok).toBe(true);
  expect(heard).toEqual([
    [30, 60],
    [30, 90],
  ]);
  const past = await probe.act("Lowest", "setValue", 85);
  expect(past.ok).toBe(false);
  expect(JSON.stringify(past)).toContain("The nearest value is 80.");
  expect(probe.seen("Lowest")).toMatchObject({ value: "30" });
  expect(probe.seen("Highest")).toMatchObject({ value: "90" });
});

test("an agent reaches an end of a Slider that its steps jump over, as the End key does", async () => {
  const probe = await mount(() => <Slider aria-label="Thirds" step={30} defaultValue={30} />);
  expect((await probe.act("Thirds", "setValue", 100)).ok).toBe(true);
  expect(probe.seen("Thirds")).toMatchObject({ value: "100" });
});

test("an agent stops at the marks of a Slider that is held to them", async () => {
  const probe = await mount(() => (
    <>
      <Slider aria-label="Marks" restrictToMarks marks={[{ value: 10 }, { value: 70 }]} />
      <Slider aria-label="Nowhere to stop" restrictToMarks />
    </>
  ));
  expect((await probe.act("Marks", "setValue", 70)).ok).toBe(true);
  expect(probe.seen("Marks")).toMatchObject({ value: "70" });
  expect((await probe.act("Marks", "setValue", 30)).ok).toBe(false);
  expect((await probe.act("Nowhere to stop", "setValue", 30)).ok).toBe(false);
});

test("an agent moves the colour sliders in the steps that they have", async () => {
  const heard: number[] = [];
  const [hue, setHue] = createSignal(0);
  const [alpha, setAlpha] = createSignal(1);
  const probe = await mount(() => (
    <>
      <HueSlider
        aria-label="Hue"
        value={hue()}
        onChange={(to) => setHue(to)}
        onChangeEnd={(to) => heard.push(to)}
      />
      <AlphaSlider
        aria-label="Alpha"
        color="red"
        value={alpha()}
        onChange={(to) => setAlpha(to)}
        onChangeEnd={(to) => heard.push(to)}
      />
    </>
  ));
  for (const noNumber of ["", "loud"]) {
    expect((await probe.act("Hue", "setValue", noNumber)).ok, noNumber).toBe(false);
  }
  expect((await probe.act("Hue", "setValue", 217)).ok).toBe(true);
  expect((await probe.act("Alpha", "setValue", 0.29)).ok).toBe(true);
  expect(heard).toEqual([217, 0.29]);
  expect((await probe.act("Hue", "setValue", 21.5)).ok).toBe(false);
  expect((await probe.act("Alpha", "setValue", 0.295)).ok).toBe(false);
  expect(probe.seen("Hue")).toMatchObject({ value: "217", max: 360 });
  expect(probe.seen("Alpha")).toMatchObject({ value: "0.29", max: 1 });
});

test("an agent is told of a slider that stays where it is", async () => {
  const probe = await mount(() => (
    <>
      <Slider aria-label="Kept" value={20} />
      <Slider aria-label="Off" defaultValue={20} disabled />
      <HueSlider aria-label="Kept hue" value={20} />
      <fieldset disabled>
        <Slider aria-label="In a fieldset" defaultValue={20} />
      </fieldset>
    </>
  ));
  for (const name of ["Kept", "Off", "Kept hue", "In a fieldset"]) {
    expect((await probe.act(name, "setValue", 50)).ok, name).toBe(false);
    expect(probe.seen(name)?.value, name).toBe("20");
  }
});

test("an agent zooms an ImageCropper with its slider", async () => {
  const heard: number[] = [];
  const probe = await mount(() => (
    <ImageCropper src={dot} withControls onZoomChange={(zoom) => heard.push(zoom)} />
  ));
  await expect.poll(() => probe.act("Zoom", "setValue", 2).then(({ ok }) => ok)).toBe(true);
  expect(heard).toEqual([2]);
  expect(probe.seen("Zoom")).toMatchObject({ component: "slider", value: "2" });
});

test("an agent may ask a slider for the value that it holds between two steps", async () => {
  const probe = await mount(() => (
    <>
      <Slider aria-label="Set by the app" step={5} defaultValue={43} />
      <HueSlider aria-label="Half a degree" value={21.5} />
    </>
  ));
  expect((await probe.act("Set by the app", "setValue", 43)).ok).toBe(true);
  expect((await probe.act("Half a degree", "setValue", 21.5)).ok).toBe(true);
  expect(probe.seen("Set by the app")).toMatchObject({ value: "43" });
});

test("an agent moves a Slider again once its fieldset is turned on", async () => {
  const [off, setOff] = createSignal(true);
  const [max, setMax] = createSignal(90);
  const probe = await mount(() => (
    <fieldset disabled={off()}>
      <Slider aria-label="In turn" max={max()} />
    </fieldset>
  ));
  setMax(80);
  await atRest();
  expect((await probe.act("In turn", "setValue", 30)).ok).toBe(false);
  setOff(false);
  await atRest();
  expect((await probe.act("In turn", "setValue", 30)).ok).toBe(true);
});

test("an agent turns an AngleSlider in its steps, or to its marks", async () => {
  const heard: number[] = [];
  const probe = await mount(() => (
    <>
      <AngleSlider
        aria-label="Sail"
        step={5}
        defaultValue={90}
        onChangeEnd={(to) => heard.push(to)}
      />
      <AngleSlider
        aria-label="Wind"
        restrictToMarks
        marks={[{ value: 0 }, { value: 45 }, { value: 315 }]}
      />
    </>
  ));
  expect(probe.seen("Sail")).toMatchObject({ value: "90", min: 0, max: 355 });
  expect((await probe.act("Sail", "setValue", 135)).ok).toBe(true);
  expect(heard).toEqual([135]);
  expect((await probe.act("Sail", "setValue", 137)).ok).toBe(false);
  expect(probe.seen("Sail")?.value).toBe("135");
  expect((await probe.act("Wind", "setValue", 315)).ok).toBe(true);
  expect((await probe.act("Wind", "setValue", 300)).ok).toBe(false);
  expect(probe.seen("Wind")?.value).toBe("315");
});

test.each([
  [[-45, 0, 90], 315, -45],
  [[90, 360], 0, 360],
  [[0, 315], 315, 315],
])(
  "an agent reaches each of the marks %j of an AngleSlider by its angle within a turn",
  async (marks, asked, told) => {
    const heard: number[] = [];
    const probe = await mount(() => (
      <AngleSlider
        aria-label="Wind"
        step={90}
        defaultValue={90}
        restrictToMarks
        marks={marks.map((value) => ({ value }))}
        onChange={(to) => heard.push(to)}
      />
    ));
    expect((await probe.act("Wind", "setValue", asked)).ok).toBe(true);
    expect(probe.seen("Wind")?.value).toBe(String(asked));
    expect(heard).toEqual([told]);
  },
);

test("an agent moves the divider of a CompareSlider to any place between its ends", async () => {
  const heard: number[] = [];
  const probe = await mount(() => (
    <CompareSlider
      aria-label="Before and after"
      before="Before"
      after="After"
      onPositionChange={(to) => heard.push(to)}
    />
  ));
  expect(probe.seen("Before and after")).toMatchObject({ value: "50", min: 0, max: 100 });
  expect((await probe.act("Before and after", "setValue", 12.5)).ok).toBe(true);
  expect((await probe.act("Before and after", "setValue", 101)).ok).toBe(false);
  expect((await probe.act("Before and after", "setValue", "left")).ok).toBe(false);
  expect(heard).toEqual([12.5]);
});

test("an agent cannot move an AngleSlider or a CompareSlider that a person cannot", async () => {
  const probe = await mount(() => (
    <>
      <AngleSlider aria-label="Off" defaultValue={20} disabled />
      <AngleSlider aria-label="Read-only" defaultValue={20} readOnly />
      <fieldset disabled>
        <AngleSlider aria-label="In a fieldset" defaultValue={20} />
      </fieldset>
      <AngleSlider aria-label="Kept" value={20} />
      <CompareSlider aria-label="Divider off" defaultPosition={20} disabled before="B" after="A" />
      <CompareSlider aria-label="Divider kept" position={20} before="B" after="A" />
    </>
  ));
  for (const name of ["Off", "Read-only", "In a fieldset", "Kept", "Divider off", "Divider kept"]) {
    expect((await probe.act(name, "setValue", 50)).ok, name).toBe(false);
    expect(probe.seen(name)?.value, name).toBe("20");
  }
});

test("an agent sets a ColorPicker to a colour, moves its sliders and presses its swatches", async () => {
  const heard: string[] = [];
  const probe = await mount(() => (
    <ColorPicker
      format="rgba"
      defaultValue="rgba(255, 0, 0, 1)"
      saturationLabel="Colour"
      hueLabel="Hue"
      alphaLabel="Opacity"
      swatches={["#0000ff"]}
      onChange={(color) => heard.push(`change ${color}`)}
      onChangeEnd={(color) => heard.push(`end ${color}`)}
    />
  ));
  expect(probe.seen("Colour")).toMatchObject({ value: "rgba(255, 0, 0, 1)" });
  expect((await probe.act("Colour", "setValue", "#00ff00")).ok).toBe(true);
  expect(probe.seen("Colour")?.value).toBe("rgba(0, 255, 0, 1)");
  expect(probe.seen("Hue")?.value).toBe("120");
  expect((await probe.act("Colour", "setValue", "#00ff00")).ok).toBe(true);
  expect((await probe.act("Colour", "setValue", "sky")).ok).toBe(false);
  expect((await probe.act("Opacity", "setValue", 0.5)).ok).toBe(true);
  expect((await probe.act("Hue", "setValue", 0)).ok).toBe(true);
  expect((await probe.act("#0000ff", "press")).ok).toBe(true);
  expect(heard).toEqual([
    "change rgba(0, 255, 0, 1)",
    "end rgba(0, 255, 0, 1)",
    "change rgba(0, 255, 0, 0.5)",
    "end rgba(0, 255, 0, 0.5)",
    "change rgba(255, 0, 0, 0.5)",
    "end rgba(255, 0, 0, 0.5)",
    "change #0000ff",
    "end rgba(0, 0, 255, 1)",
  ]);
});

test("an agent is told that a ColorPicker keeps the colour that its app holds", async () => {
  const probe = await mount(() => (
    <ColorPicker value="#ff0000" saturationLabel="Colour" hueLabel="Hue" />
  ));
  expect((await probe.act("Colour", "setValue", "#00ff00")).ok).toBe(false);
  expect(probe.seen("Colour")?.value).toBe("#ff0000");
});

test("an agent presses a ColorSwatch that is a button, and sees none that is not", async () => {
  const heard: string[] = [];
  const probe = await mount(() => (
    <>
      <ColorSwatch
        component="button"
        color="red"
        aria-label="Red"
        onClick={() => heard.push("red")}
      />
      <ColorSwatch color="blue" aria-label="Blue" />
    </>
  ));
  expect((await probe.act("Red", "press")).ok).toBe(true);
  expect(heard).toEqual(["red"]);
  expect(probe.seen("Blue")).toBeUndefined();
});

test("an agent sets an empty ColorPicker to the white that it shows", async () => {
  const heard: string[] = [];
  const probe = await mount(() => (
    <ColorPicker
      defaultValue=""
      saturationLabel="Colour"
      onChange={(color) => heard.push(`change ${color}`)}
      onChangeEnd={(color) => heard.push(`end ${color}`)}
    />
  ));
  expect((await probe.act("Colour", "setValue", "#ffffff")).ok).toBe(true);
  expect(heard).toEqual(["change #ffffff", "end #ffffff"]);
});

test("an agent presses a ColorSwatch that was disabled at first", async () => {
  const heard: string[] = [];
  const [disabled, setDisabled] = createSignal(true);
  const probe = await mount(() => (
    <ColorSwatch
      component="button"
      color="red"
      aria-label="Red"
      disabled={disabled()}
      onClick={() => heard.push("red")}
    />
  ));
  expect((await probe.act("Red", "press")).ok).toBe(false);
  setDisabled(false);
  flush();
  expect((await probe.act("Red", "press")).ok).toBe(true);
  expect(heard).toEqual(["red"]);
});
