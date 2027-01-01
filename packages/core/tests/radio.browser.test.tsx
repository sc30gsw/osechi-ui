import { type JSX, render } from "@solidjs/web";
import { createMemo, createSignal, Errored, flush, For, Loading, Show } from "solid-js";
import { afterEach, beforeAll, expect, onTestFinished, test, vi } from "vite-plus/test";
import { commands, userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { errorsOfThePage } from "#/tests/errors-of-the-page.ts";
import { createForm } from "../../form/src/index.ts";

const { Card, DirectionProvider, Portal, Radio } =
  (await import("#/dist/index.js")) as typeof Library;

beforeAll(async () => {
  const stylesheet = document.createElement("link");
  stylesheet.rel = "stylesheet";
  stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
  const loaded = new Promise((resolve, reject) => {
    stylesheet.addEventListener("load", resolve);
    stylesheet.addEventListener("error", reject);
  });
  document.head.append(stylesheet);
  await loaded;
});

const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

function mounted(view: () => JSX.Element) {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(view, host);
  cleanups.push(() => {
    dispose();
    host.remove();
  });
  flush();
  return host;
}

const inTheNextTask = () => new Promise((resolve) => setTimeout(resolve));

const radiosIn = (host: ParentNode) => [
  ...host.querySelectorAll<HTMLInputElement>('input[type="radio"]'),
];

const cardsIn = (host: ParentNode) => [
  ...host.querySelectorAll<HTMLButtonElement>('button[role="radio"]'),
];

const chosenIn = (host: ParentNode) =>
  radiosIn(host)
    .filter((radio) => radio.checked)
    .map((radio) => radio.value);

const chosenCardsIn = (host: ParentNode) =>
  cardsIn(host)
    .filter((card) => card.getAttribute("aria-checked") === "true")
    .map((card) => card.textContent);

const tabStopsIn = (host: ParentNode) =>
  cardsIn(host)
    .filter((card) => card.tabIndex === 0)
    .map((card) => card.textContent);

const press = async (element: HTMLElement) => {
  await userEvent.click(element);
  await inTheNextTask();
};

const pressKey = async (key: string) => {
  await userEvent.keyboard(key);
  await inTheNextTask();
};

const threeRadios = () => (
  <>
    <Radio label="A" value="a" />
    <Radio label="B" value="b" />
    <Radio label="C" value="c" />
  </>
);

test("a required radio nobody chose has one line in the error's colour once the form is submitted, thicker with the keyboard's focus, and its own look once chosen", async () => {
  const host = mounted(() => (
    <form>
      <Radio label="Tokyo" name="city" required />
      <button type="submit">Send</button>
    </form>
  ));
  const [radio] = radiosIn(host);
  radio.addEventListener("invalid", (event) => event.preventDefault());
  const lines = () => {
    const { borderTopColor, outlineColor, outlineWidth } = getComputedStyle(radio);
    return { border: borderTopColor, colour: outlineColor, width: outlineWidth };
  };
  const line = (width: string) => ({
    border: "rgba(0, 0, 0, 0)",
    colour: "oklch(0.6532 0.2328 25.74)",
    width,
  });
  expect(lines().width, "at first").toBe("0px");
  await userEvent.click(host.querySelector("button") as HTMLElement);
  await expect.poll(lines, { message: "submitted" }).toEqual(line("1px"));
  await userEvent.tab({ shift: true });
  expect(document.activeElement).toBe(radio);
  await expect.poll(lines, { message: "with the focus" }).toEqual(line("2px"));
  await userEvent.keyboard(" ");
  await expect.poll(() => lines().colour, { message: "chosen" }).not.toBe(line("2px").colour);
  expect(lines().width, "chosen").toBe("2px");
});

test("a group chooses the radio that is pressed, tells its value once, and lets go of the one before", async () => {
  const heard = vi.fn();
  const host = mounted(() => <Radio.Group onChange={heard}>{threeRadios()}</Radio.Group>);
  expect(chosenIn(host), "at first").toEqual([]);
  for (const radio of radiosIn(host).slice(0, 2)) await press(radio);
  await press(radiosIn(host)[1]);
  expect(chosenIn(host)).toEqual(["b"]);
  expect(heard.mock.calls).toEqual([["a"], ["b"]]);
});

test("the arrow keys choose in a group of radios, which is one tab stop", async () => {
  const host = mounted(() => <Radio.Group defaultValue="b">{threeRadios()}</Radio.Group>);
  const [, b] = radiosIn(host);
  b.focus();
  await pressKey("{ArrowDown}");
  expect(chosenIn(host)).toEqual(["c"]);
  expect(document.activeElement).toBe(radiosIn(host)[2]);
});

test("a press that a group's app refuses gives the choice back to the radio it took it from", async () => {
  const heard = vi.fn();
  const host = mounted(() => (
    <Radio.Group value="a" onChange={heard}>
      {threeRadios()}
    </Radio.Group>
  ));
  await press(radiosIn(host)[1]);
  expect(chosenIn(host)).toEqual(["a"]);
  expect(heard.mock.calls).toEqual([["b"]]);
});

test("a press that a group with null refuses leaves no radio chosen", async () => {
  const host = mounted(() => <Radio.Group value={null}>{threeRadios()}</Radio.Group>);
  await press(radiosIn(host)[1]);
  expect(chosenIn(host)).toEqual([]);
});

test("a readOnly group tells nothing and keeps its value for a press and an arrow key, while each radio still hears its own change", async () => {
  const [group, own] = [vi.fn(), vi.fn()];
  const host = mounted(() => (
    <Radio.Group readOnly defaultValue="a" onChange={group}>
      <Radio label="A" value="a" />
      <Radio label="B" value="b" onChange={own} />
    </Radio.Group>
  ));
  const [a, b] = radiosIn(host);
  await press(b);
  expect(chosenIn(host)).toEqual(["a"]);
  a.focus();
  await pressKey("{ArrowDown}");
  expect(chosenIn(host)).toEqual(["a"]);
  expect(group).not.toHaveBeenCalled();
  expect(own).toHaveBeenCalledTimes(2);
});

test("radios of one name whose app holds them show what the app has after a press it refuses and one it takes", async () => {
  const [plan, setPlan] = createSignal("free");
  let takes = false;
  const host = mounted(() => (
    <form>
      <Radio
        name="plan"
        label="Free"
        value="free"
        checked={plan() === "free"}
        onChange={(event) => {
          if (takes) setPlan(event.currentTarget.value);
        }}
      />
      <Radio
        name="plan"
        label="Team"
        value="team"
        checked={plan() === "team"}
        onChange={(event) => {
          if (takes) setPlan(event.currentTarget.value);
        }}
      />
    </form>
  ));
  const [, team] = radiosIn(host);
  await press(team);
  expect(chosenIn(host), "refused").toEqual(["free"]);
  takes = true;
  await press(team);
  expect(chosenIn(host), "taken").toEqual(["team"]);
});

test("a press gives nothing back to a radio of the same name in another form", async () => {
  const host = mounted(() => (
    <>
      <form>
        <Radio name="plan" aria-label="One" value="one" checked />
      </form>
      <form>
        <Radio name="plan" aria-label="Two" value="two" />
        <Radio name="plan" aria-label="Three" value="three" checked={false} />
      </form>
    </>
  ));
  const [, two, three] = radiosIn(host);
  await press(two);
  await press(three);
  expect(chosenIn(host)).toEqual(["one"]);
});

test("a radio alone keeps the choice of the user, and one whose app holds it goes back", async () => {
  const host = mounted(() => (
    <>
      <Radio label="Own" value="own" />
      <Radio label="Held" value="held" checked={false} />
    </>
  ));
  for (const radio of radiosIn(host)) await press(radio);
  expect(chosenIn(host)).toEqual(["own"]);
});

test.for([undefined, null])("a checked that goes to %s leaves the radio as it is", async (none) => {
  const [checked, setChecked] = createSignal<boolean | null | undefined>(true);
  const host = mounted(() => <Radio label="A" value="a" checked={checked() as boolean} />);
  setChecked(none);
  flush();
  expect(chosenIn(host)).toEqual(["a"]);
});

test("a readOnly radio keeps the choice for a press on it, on its label and with Space, takes focus, and tells no change", async () => {
  const changed = vi.fn();
  const host = mounted(() => (
    <form>
      <Radio name="plan" label="Free" value="free" defaultChecked />
      <Radio name="plan" label="Team" value="team" readOnly onChange={changed} />
    </form>
  ));
  const [, team] = radiosIn(host);
  await press(team);
  await press(host.querySelectorAll("label")[1]);
  team.focus();
  await pressKey(" ");
  expect(document.activeElement).toBe(team);
  expect(chosenIn(host)).toEqual(["free"]);
  expect(changed).not.toHaveBeenCalled();
});

test("a value and a checked that arrive later choose, with no diagnostic", async () => {
  const warned = [vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
  onTestFinished(() => {
    for (const spy of warned) spy.mockRestore();
  });
  const saved = Promise.withResolvers<string>();
  const host = mounted(() => {
    const city = createMemo(() => saved.promise);
    return (
      <Loading fallback="Loading">
        <Radio label="Held" value="held" checked={city() === "a"} />
        <Radio.Group label="Radios" value={city()}>
          <Radio label="A" value="a" />
        </Radio.Group>
        <Radio.Group label="Cards" value={city()}>
          <Radio.Card value="a">A</Radio.Card>
        </Radio.Group>
      </Loading>
    );
  });
  saved.resolve("a");
  await expect.poll(() => chosenIn(host)).toEqual(["held", "a"]);
  expect(chosenCardsIn(host)).toEqual(["A"]);
  for (const spy of warned) expect(spy.mock.calls).toEqual([]);
});

test("a reset of the form brings defaultChecked back, and leaves what an app or a group holds", async () => {
  const [plan, setPlan] = createSignal("");
  const host = mounted(() => (
    <form>
      <Radio name="own" label="One" value="one" defaultChecked />
      <Radio name="own" label="Two" value="two" />
      <Radio
        name="held"
        label="Held"
        value="held"
        checked={plan() === "held"}
        onChange={() => setPlan("held")}
      />
      <Radio.Group label="Group" defaultValue="a">
        {threeRadios()}
      </Radio.Group>
    </form>
  ));
  const [, two, held, , b] = radiosIn(host);
  for (const radio of [two, held, b]) await press(radio);
  expect(chosenIn(host), "pressed").toEqual(["two", "held", "b"]);
  host.querySelector("form")?.reset();
  await inTheNextTask();
  expect(chosenIn(host), "reset").toEqual(["one", "held", "b"]);
});

test("a form sends the value of the chosen radio in the name of the group, and a radio's own name wins", async () => {
  const host = mounted(() => (
    <form>
      <Radio.Group name="city" defaultValue="b">
        {threeRadios()}
        <Radio label="D" value="d" name="other" />
      </Radio.Group>
      <Radio.Group defaultValue="a">{threeRadios()}</Radio.Group>
      <Radio.Group defaultValue="c">{threeRadios()}</Radio.Group>
    </form>
  ));
  const sent = [...new FormData(host.querySelector("form") as HTMLFormElement)];
  expect(sent.map(([, value]) => value)).toEqual(["b", "a", "c"]);
  expect(sent[0]).toEqual(["city", "b"]);
  expect(new Set(sent.map(([name]) => name)).size).toBe(3);
  expect(radiosIn(host)[3].name).toBe("other");
});

test("a group of numbers tells numbers", async () => {
  const heard = vi.fn();
  const host = mounted(() => (
    <Radio.Group<number> defaultValue={0} onChange={heard}>
      <Radio label="None" value={0} />
      <Radio label="One" value={1} />
      <Radio.Card value={2}>Two</Radio.Card>
      <Radio.Card value={0}>Zero</Radio.Card>
    </Radio.Group>
  ));
  await press(radiosIn(host)[1]);
  for (const card of cardsIn(host)) await press(card);
  expect(heard.mock.calls).toEqual([[1], [2], [0]]);
  expect(radiosIn(host).map((radio) => radio.checked)).toEqual([true, false]);
});

test("a radio and a group take the props of a form's field", async () => {
  const made: { form?: ReturnType<typeof tripForm> } = {};
  const tripForm = () =>
    createForm({
      initialValues: { city: "" },
      validate: { city: (value: string) => (value ? null : "Choose a city") },
    });
  const host = mounted(() => {
    const form = (made.form = tripForm());
    return (
      <Radio.Group label="City" {...form.getInputProps("city")}>
        {threeRadios()}
      </Radio.Group>
    );
  });
  made.form?.validate();
  flush();
  await expect.poll(() => host.textContent).toContain("Choose a city");
  expect(host.querySelector('[role="radiogroup"]')?.getAttribute("aria-invalid")).toBe("true");
  await press(radiosIn(host)[1]);
  expect(made.form?.getValues()).toEqual({ city: "b" });
});

test("a radio whose app throws on change, and the radio it took the choice from, are then as the app has them", async () => {
  const errors = errorsOfThePage();
  const host = mounted(() => (
    <Radio.Group
      value="a"
      onChange={() => {
        throw new Error("refused");
      }}
    >
      {threeRadios()}
    </Radio.Group>
  ));
  await press(radiosIn(host)[1]);
  expect(errors).toHaveBeenCalledOnce();
  expect(chosenIn(host)).toEqual(["a"]);
});

function slowAnswers() {
  let answer: Promise<unknown> = Promise.resolve();
  const Results = (props: { of: unknown }): JSX.Element => {
    const found = createMemo(() => {
      const asked = String(props.of);
      return answer.then(() => asked);
    });
    return (
      <Loading fallback="Loading">
        <output>{found()}</output>
      </Loading>
    );
  };
  return {
    Results,
    hold: () => {
      const held = Promise.withResolvers<void>();
      answer = held.promise;
      return () => held.resolve();
    },
  };
}

test("a radio stays chosen while the update of the app that took the choice loads", async () => {
  const { Results, hold } = slowAnswers();
  const [city, setCity] = createSignal<string | null>("a");
  const host = mounted(() => (
    <>
      <Radio.Group value={city()} onChange={(next) => setCity(next)}>
        {threeRadios()}
      </Radio.Group>
      <Results of={city()} />
    </>
  ));
  const settledAt = (text: string) =>
    expect.poll(() => host.querySelector("output")?.textContent).toBe(text);
  await settledAt("a");
  const answer = hold();
  for (const radio of radiosIn(host).slice(1)) {
    await press(radio);
    expect(chosenIn(host), "while it loads").toEqual([radio.value]);
  }
  answer();
  await settledAt("c");
  expect(chosenIn(host), "loaded").toEqual(["c"]);
});

test("a handler that takes a radio or a card off the page at once still lets the group hear the press", async () => {
  const errors = errorsOfThePage();
  const heard = vi.fn();
  const [trip, setTrip] = createSignal<{ city: string } | undefined>();
  const start = () => {
    setTrip({ city: "a" });
    flush();
  };
  const leave = () => {
    setTrip(undefined);
    flush();
  };
  const host = mounted(() => (
    <>
      <Radio.Group onChange={leave}>
        <Show when={trip()}>
          {(held) => <Radio label="A" value={held().city} onChange={heard} />}
        </Show>
      </Radio.Group>
      <Radio.Group onChange={heard}>
        <Show when={trip()}>
          {(held) => (
            <Radio.Card value={held().city} onClick={leave}>
              A
            </Radio.Card>
          )}
        </Show>
      </Radio.Group>
    </>
  ));
  start();
  await press(radiosIn(host)[0]);
  expect(heard, "the radio").toHaveBeenCalledOnce();
  start();
  heard.mockClear();
  await press(cardsIn(host)[0]);
  expect(heard.mock.calls, "the card").toEqual([["a"]]);
  expect(errors).not.toHaveBeenCalled();
});

const cards = (disabled: readonly string[] = []) => (
  <>
    {["a", "b", "c"].map((value) => (
      <Radio.Card value={value} disabled={disabled.includes(value)}>
        {value}
      </Radio.Card>
    ))}
  </>
);

test("a group of cards has one tab stop: the chosen card, or the first that is not disabled", async () => {
  const [value, setValue] = createSignal<string | null>(null);
  const [disabled, setDisabled] = createSignal<readonly string[]>([]);
  const host = mounted(() => (
    <Radio.Group value={value()}>
      {["a", "b", "c"].map((each) => (
        <Radio.Card value={each} disabled={disabled().includes(each)}>
          {each}
        </Radio.Card>
      ))}
    </Radio.Group>
  ));
  const stops: string[][] = [];
  for (const [nextValue, nextDisabled] of [
    [null, []],
    [null, ["a"]],
    ["c", ["a"]],
    ["c", ["c"]],
  ] as const) {
    setValue(nextValue);
    setDisabled(nextDisabled);
    await inTheNextTask();
    stops.push(tabStopsIn(host));
  }
  expect(stops).toEqual([["a"], ["b"], ["c"], ["a"]]);
});

test("the tab stop follows cards that come and go, in the order of the page", () => {
  const [shows, setShows] = createSignal(false);
  const host = mounted(() => (
    <Radio.Group>
      <Show when={shows()}>
        <Radio.Card value="first">first</Radio.Card>
      </Show>
      <Radio.Card value="second">second</Radio.Card>
    </Radio.Group>
  ));
  expect(tabStopsIn(host)).toEqual(["second"]);
  setShows(true);
  flush();
  expect(tabStopsIn(host)).toEqual(["first"]);
  setShows(false);
  flush();
  expect(tabStopsIn(host)).toEqual(["second"]);
});

test.for([
  ["ltr", "{ArrowDown}", "c"],
  ["ltr", "{ArrowRight}", "c"],
  ["ltr", "{ArrowUp}", "a"],
  ["ltr", "{ArrowLeft}", "a"],
  ["rtl", "{ArrowRight}", "a"],
  ["rtl", "{ArrowLeft}", "c"],
  ["rtl", "{ArrowDown}", "c"],
] as const)("in %s, %s from the middle card focuses and chooses %s", async ([dir, key, to]) => {
  const host = mounted(() => (
    <DirectionProvider initialDirection={dir} detectDirection={false}>
      <div dir={dir}>
        <Radio.Group defaultValue="b">{cards()}</Radio.Group>
      </div>
    </DirectionProvider>
  ));
  onTestFinished(() => document.documentElement.removeAttribute("dir"));
  cardsIn(host)[1].focus();
  await pressKey(key);
  expect(chosenCardsIn(host)).toEqual([to]);
  expect(document.activeElement?.textContent).toBe(to);
  expect(tabStopsIn(host)).toEqual([to]);
});

test("the arrow keys go round the cards and pass over the disabled ones", async () => {
  const heard = vi.fn();
  const host = mounted(() => (
    <Radio.Group defaultValue="a" onChange={heard}>
      {cards(["b"])}
    </Radio.Group>
  ));
  cardsIn(host)[0].focus();
  await pressKey("{ArrowDown}");
  await pressKey("{ArrowDown}");
  await pressKey("{ArrowUp}");
  expect(heard.mock.calls).toEqual([["c"], ["a"], ["c"]]);
});

test.for([
  ["one card has a name of its own", undefined, "own"],
  ["the group's name is empty", "", undefined],
] as const)(
  "the arrow keys reach every card of the group and none outside it when %s",
  async ([, group, own]) => {
    const host = mounted(() => (
      <>
        <Radio.Group name={group}>
          <Radio.Card value="a" name={own}>
            a
          </Radio.Card>
          <Radio.Card value="b">b</Radio.Card>
        </Radio.Group>
        <Radio.Card name={own}>outside</Radio.Card>
      </>
    ));
    cardsIn(host)[0].focus();
    await pressKey("{ArrowDown}");
    expect(chosenCardsIn(host)).toEqual(["b"]);
    await pressKey("{ArrowDown}");
    expect(chosenCardsIn(host)).toEqual(["a"]);
  },
);

test("the tab stop passes over a card in a fieldset while that is disabled", async () => {
  const [disabled, setDisabled] = createSignal(true);
  const host = mounted(() => (
    <Radio.Group>
      <fieldset disabled={disabled()}>
        <Radio.Card value="a">a</Radio.Card>
      </fieldset>
      <Radio.Card value="b">b</Radio.Card>
    </Radio.Group>
  ));
  const stops = [tabStopsIn(host)];
  for (const next of [false, true]) {
    setDisabled(next);
    await inTheNextTask();
    stops.push(tabStopsIn(host));
  }
  expect(stops).toEqual([["b"], ["a"], ["b"]]);
});

test("the tab stop leaves a card that a rule outside the group hides, though the group keeps its size", async () => {
  const [narrow, setNarrow] = createSignal(false);
  const host = mounted(() => (
    <div class={narrow() ? "narrow" : undefined}>
      <style>{".narrow .wide-only { display: none }"}</style>
      <Radio.Group>
        <div style={{ display: "flex", height: "50px" }}>
          <Radio.Card value="a" class="wide-only">
            a
          </Radio.Card>
          <Radio.Card value="b">b</Radio.Card>
        </div>
      </Radio.Group>
    </div>
  ));
  await vi.waitFor(() => expect(tabStopsIn(host)).toEqual(["a"]));
  setNarrow(true);
  await vi.waitFor(() => expect(tabStopsIn(host)).toEqual(["b"]));
});

test("cards of a group that sit in a portal have one tab stop, which follows them", async () => {
  const [off, setOff] = createSignal(false);
  mounted(() => (
    <Radio.Group>
      <Portal>
        <div class="away">
          <Radio.Card value="a" disabled={off()}>
            a
          </Radio.Card>
          <Radio.Card value="b">b</Radio.Card>
          <Radio.Card value="c">c</Radio.Card>
        </div>
      </Portal>
    </Radio.Group>
  ));
  await vi.waitFor(() => expect(document.querySelector(".away")).not.toBeNull());
  const away = document.querySelector(".away") as HTMLElement;
  expect(tabStopsIn(away)).toEqual(["a"]);
  setOff(true);
  await inTheNextTask();
  expect(tabStopsIn(away)).toEqual(["b"]);
  await press(cardsIn(away)[2]);
  expect(tabStopsIn(away)).toEqual(["c"]);
});

test("a group in a fieldset that is enabled later has one tab stop", () => {
  const [locked, setLocked] = createSignal(true);
  const host = mounted(() => (
    <fieldset disabled={locked()}>
      <Radio.Group>{cards()}</Radio.Group>
    </fieldset>
  ));
  setLocked(false);
  flush();
  expect(tabStopsIn(host)).toEqual(["a"]);
});

test.for([
  ["hidden", { hidden: true }],
  ["inert", { inert: true }],
  ["not displayed", { style: { display: "none" } }],
  ["not visible", { style: { visibility: "hidden" } }],
] as const)("the tab stop and the arrow keys pass over a card while it is %s", async ([, away]) => {
  const [isAway, setIsAway] = createSignal(true);
  const host = mounted(() => (
    <Radio.Group>
      <Radio.Card value="a" {...(isAway() ? away : {})}>
        a
      </Radio.Card>
      {["b", "c"].map((value) => (
        <Radio.Card value={value}>{value}</Radio.Card>
      ))}
    </Radio.Group>
  ));
  expect(tabStopsIn(host)).toEqual(["b"]);
  cardsIn(host)[1].focus();
  await pressKey("{ArrowUp}");
  expect(chosenCardsIn(host)).toEqual(["c"]);
  setIsAway(false);
  await inTheNextTask();
  await pressKey("{ArrowDown}");
  expect(chosenCardsIn(host)).toEqual(["a"]);
});

test("the tab stop leaves a card that the page's own rule hides when the group gets narrow", async () => {
  const [width, setWidth] = createSignal("400px");
  const host = mounted(() => (
    <div style={{ width: width(), "container-type": "inline-size" }}>
      <style>{"@container (max-width: 300px) { .wide-only { display: none } }"}</style>
      <Radio.Group>
        <Radio.Card value="a" class="wide-only">
          a
        </Radio.Card>
        <Radio.Card value="b">b</Radio.Card>
      </Radio.Group>
    </div>
  ));
  await vi.waitFor(() => expect(tabStopsIn(host)).toEqual(["a"]));
  setWidth("200px");
  await vi.waitFor(() => expect(tabStopsIn(host)).toEqual(["b"]));
});

test("the tab stop leaves a card that its own Loading takes off the page, and comes back to it", async () => {
  const [query, setQuery] = createSignal(0);
  const answers: (() => void)[] = [];
  const host = mounted(() => {
    const answer = createMemo(() => {
      const asked = query();
      return asked === 0 ? "a" : new Promise<string>((resolve) => answers.push(() => resolve("a")));
    });
    return (
      <Radio.Group>
        <Loading on={query()} fallback="loading">
          <Radio.Card value="a">{answer()}</Radio.Card>
        </Loading>
        <Radio.Card value="b">b</Radio.Card>
      </Radio.Group>
    );
  });
  expect(tabStopsIn(host)).toEqual(["a"]);
  setQuery(1);
  await inTheNextTask();
  expect(host.textContent).toContain("loading");
  expect(tabStopsIn(host)).toEqual(["b"]);
  for (const answer of answers) answer();
  await inTheNextTask();
  expect(tabStopsIn(host)).toEqual(["a"]);
});

test("a press on a card shows at once while another card's disabled loads again", async () => {
  const [query, setQuery] = createSignal(0);
  const host = mounted(() => {
    const isOff = createMemo(() => (query() === 0 ? false : new Promise<boolean>(() => {})));
    return (
      <Radio.Group>
        <Radio.Card value="a">a</Radio.Card>
        <Radio.Card value="b">b</Radio.Card>
        <Loading>
          <Radio.Card value="c" disabled={isOff()}>
            c
          </Radio.Card>
        </Loading>
      </Radio.Group>
    );
  });
  setQuery(1);
  flush();
  await press(cardsIn(host)[1]);
  expect(chosenCardsIn(host)).toEqual(["b"]);
});

test("a card whose disabled throws shows the fallback of its own Errored, and the group goes on", async () => {
  const [breaks, setBreaks] = createSignal(false);
  const disabled = () => {
    if (breaks()) throw new Error("no answer");
    return false;
  };
  const host = mounted(() => (
    <Radio.Group>
      <Errored fallback="broken">
        <Radio.Card value="a" disabled={disabled()}>
          a
        </Radio.Card>
      </Errored>
      <Radio.Card value="b">b</Radio.Card>
    </Radio.Group>
  ));
  setBreaks(true);
  await inTheNextTask();
  expect(host.textContent).toContain("broken");
  await press(cardsIn(host)[0]);
  expect(chosenCardsIn(host)).toEqual(["b"]);
});

test("the tab stop is the first card of the page after the cards change places", async () => {
  const [names, setNames] = createSignal(["a", "b", "c"]);
  const host = mounted(() => (
    <Radio.Group>
      <For each={names()}>{(name) => <Radio.Card value={name}>{name}</Radio.Card>}</For>
    </Radio.Group>
  ));
  setNames(["c", "b", "a"]);
  await inTheNextTask();
  expect(cardsIn(host).map((card) => card.textContent)).toEqual(["c", "b", "a"]);
  expect(tabStopsIn(host)).toEqual(["c"]);
});

test("a card whose own data goes away leaves the group beside another, and the group still works", async () => {
  const errors = errorsOfThePage();
  const [trip, setTrip] = createSignal<{ city: string; full: boolean } | undefined>({
    city: "a",
    full: false,
  });
  const host = mounted(() => (
    <Radio.Group>
      <Show when={trip()}>
        {(held) => (
          <Radio.Card value={held().city} disabled={held().full}>
            a
          </Radio.Card>
        )}
      </Show>
      <Radio.Card value="b">b</Radio.Card>
    </Radio.Group>
  ));
  setTrip(undefined);
  await inTheNextTask();
  expect(tabStopsIn(host)).toEqual(["b"]);
  await press(cardsIn(host)[0]);
  expect(chosenCardsIn(host)).toEqual(["b"]);
  expect(errors).not.toHaveBeenCalled();
});

test("a group waits for a readOnly that still loads, and a press after it is heard", async () => {
  const errors = errorsOfThePage();
  const heard = vi.fn();
  let answer: (readOnly: boolean) => void = () => {};
  const host = mounted(() => {
    const readOnly = createMemo(() => new Promise<boolean>((resolve) => (answer = resolve)));
    return (
      <Loading fallback="loading">
        <Radio.Group readOnly={readOnly()} onChange={heard}>
          <Radio label="A" value="a" />
        </Radio.Group>
      </Loading>
    );
  });
  expect(host.textContent).toBe("loading");
  answer(false);
  await inTheNextTask();
  await press(radiosIn(host)[0]);
  expect(heard.mock.calls).toEqual([["a"]]);
  expect(errors).not.toHaveBeenCalled();
});

test("ref is called once for a radio and once for a card", () => {
  const [radio, card] = [vi.fn(), vi.fn()];
  const host = mounted(() => (
    <Radio.Group>
      <Radio label="A" value="a" ref={(element) => radio(element)} />
      <Radio.Card value="b" ref={(element) => card(element)}>
        b
      </Radio.Card>
    </Radio.Group>
  ));
  expect(radio.mock.calls).toEqual([[radiosIn(host)[0]]]);
  expect(card.mock.calls).toEqual([[cardsIn(host)[0]]]);
});

test("a group of booleans tells its app a boolean for a radio and for a card, and a form sends the radio's text", async () => {
  const heard = vi.fn();
  const host = mounted(() => (
    <form>
      <Radio.Group<boolean> name="agreed" defaultValue={true} onChange={heard}>
        <Radio label="Yes" value={true} />
        <Radio label="No" value={false} />
        <Radio.Card value={true}>yes</Radio.Card>
      </Radio.Group>
    </form>
  ));
  const sent = () => new FormData(host.querySelector("form") as HTMLFormElement).get("agreed");
  expect(sent()).toBe("true");
  await press(radiosIn(host)[1]);
  expect(sent()).toBe("false");
  await press(cardsIn(host)[0]);
  expect(heard.mock.calls).toEqual([[false], [true]]);
  expect(chosenIn(host)).toEqual(["true"]);
});

test("Home, End, an arrow key with a modifier and one the app prevents move nothing", async () => {
  const host = mounted(() => (
    <Radio.Group defaultValue="b">
      <Radio.Card value="a">a</Radio.Card>
      <Radio.Card
        value="b"
        onKeyDown={(event) => {
          if (event.key === "ArrowUp") event.preventDefault();
        }}
      >
        b
      </Radio.Card>
      <Radio.Card value="c">c</Radio.Card>
    </Radio.Group>
  ));
  cardsIn(host)[1].focus();
  const withModifiers = ["Shift", "Control", "Alt", "Meta"].map(
    (modifier) => `{${modifier}>}{ArrowDown}{/${modifier}}`,
  );
  for (const key of ["{Home}", "{End}", "{ArrowUp}", ...withModifiers]) {
    await pressKey(key);
    expect(chosenCardsIn(host), key).toEqual(["b"]);
    expect(document.activeElement?.textContent, key).toBe("b");
  }
});

test("the page does not scroll for an arrow key a group of cards takes, and does for one on a card with neither group nor name", () => {
  const pressed = vi.fn();
  const host = mounted(() => (
    <>
      <Radio.Group>{cards()}</Radio.Group>
      <Radio.Card onClick={pressed}>alone</Radio.Card>
    </>
  ));
  const [first, , , alone] = cardsIn(host);
  const scrolls = [first, alone].map((card) =>
    card.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }),
    ),
  );
  expect(scrolls).toEqual([false, true]);
  expect(pressed).not.toHaveBeenCalled();
});

test("a group that holds its own value shows the card an arrow key chooses before its app hears of it", async () => {
  const shown: unknown[] = [];
  const host = mounted(() => (
    <Radio.Group defaultValue="a" onChange={() => shown.push(chosenCardsIn(host))}>
      {cards()}
    </Radio.Group>
  ));
  cardsIn(host)[0].focus();
  await pressKey("{ArrowDown}");
  expect(shown).toEqual([["b"]]);
});

test("cards of one name with no group move and press by the arrow keys, and the app holds the choice", async () => {
  const [city, setCity] = createSignal("a");
  const host = mounted(() => (
    <>
      {["a", "b"].map((value) => (
        <Radio.Card
          name="city"
          value={value}
          checked={city() === value}
          onClick={() => setCity(value)}
        >
          {value}
        </Radio.Card>
      ))}
      <Radio.Card name="other">other</Radio.Card>
    </>
  ));
  cardsIn(host)[0].focus();
  await pressKey("{ArrowDown}");
  expect(chosenCardsIn(host)).toEqual(["b"]);
  await pressKey("{ArrowDown}");
  expect(chosenCardsIn(host)).toEqual(["a"]);
  expect(tabStopsIn(host)).toEqual(["a", "b", "other"]);
});

test("a press on the card that is chosen already tells the group's app its value again, and a card with no value tells nothing", async () => {
  const heard = vi.fn();
  const host = mounted(() => (
    <Radio.Group defaultValue="a" onChange={heard}>
      <Radio.Card value="a">a</Radio.Card>
      <Radio.Card>none</Radio.Card>
    </Radio.Group>
  ));
  for (const card of cardsIn(host)) await press(card);
  expect(heard.mock.calls).toEqual([["a"]]);
  expect(chosenCardsIn(host)).toEqual(["a"]);
});

test("a disabled group disables its radios and none of its cards, and a readOnly one keeps its value for a press on a card", async () => {
  const [locked, setLocked] = createSignal<{ disabled?: boolean; readOnly?: boolean }>({
    disabled: true,
  });
  const host = mounted(() => (
    <Radio.Group {...locked()}>
      <Radio label="a" value="a" />
      <Radio.Card value="b">b</Radio.Card>
      <Radio.Card value="c">c</Radio.Card>
    </Radio.Group>
  ));
  const [b, c] = cardsIn(host);
  expect([radiosIn(host)[0].disabled, b.disabled]).toEqual([true, false]);
  await press(b);
  expect(chosenCardsIn(host)).toEqual(["b"]);
  setLocked({ readOnly: true });
  flush();
  await press(c);
  expect(chosenCardsIn(host)).toEqual(["b"]);
});

test("neither Enter nor Space on a card submits the form around it", async () => {
  const submitted = vi.fn((event: Event) => event.preventDefault());
  const host = mounted(() => (
    <form onSubmit={submitted}>
      <Radio.Group>{cards()}</Radio.Group>
    </form>
  ));
  const [a, b] = cardsIn(host);
  a.focus();
  await pressKey(" ");
  expect(chosenCardsIn(host)).toEqual(["a"]);
  b.focus();
  await pressKey("{Enter}");
  expect(chosenCardsIn(host)).toEqual(["b"]);
  expect(submitted).not.toHaveBeenCalled();
});

test("an indicator in a card shows the card's choice, and one with its own checked shows that", async () => {
  const host = mounted(() => (
    <Radio.Group>
      <Radio.Card value="a">
        <Radio.Indicator />
      </Radio.Card>
      <Radio.Card value="b">
        <Radio.Indicator checked={false} />
      </Radio.Card>
    </Radio.Group>
  ));
  const shown = () =>
    [...host.querySelectorAll(".osechi-RadioIndicator-root")].map((each) =>
      each.hasAttribute("data-checked"),
    );
  expect(shown()).toEqual([false, false]);
  const [a, b] = cardsIn(host);
  await press(a);
  expect(shown()).toEqual([true, false]);
  await press(b);
  expect(shown()).toEqual([false, false]);
});

test("a disabled fieldset fades a radio and its label as its own disabled does", () => {
  const lookOf = (host: Element) => {
    const [label, radio] = [host.querySelector("label"), radiosIn(host)[0]] as [
      HTMLElement,
      HTMLElement,
    ];
    return {
      label: getComputedStyle(label).opacity,
      radio: getComputedStyle(radio.parentElement as HTMLElement).opacity,
      cursors: [getComputedStyle(label).cursor, getComputedStyle(radio).cursor],
    };
  };
  const own = lookOf(mounted(() => <Radio label="A" disabled />));
  const around = lookOf(
    mounted(() => (
      <fieldset disabled>
        <Radio label="A" />
      </fieldset>
    )),
  );
  expect(around).toEqual(own);
  expect(own).toEqual({ label: "0.5", radio: "0.5", cursors: ["not-allowed", "not-allowed"] });
});

test("a radio is a radio whatever type attributes gives its input", () => {
  const type: PropertyKey = "type";
  const host = mounted(() => <Radio label="A" attributes={{ radio: { [type]: "checkbox" } }} />);
  expect(radiosIn(host)).toHaveLength(1);
});

test("a Radio.Card in a Card keeps its own corner and gives none back", () => {
  const host = mounted(() => (
    <Card radius="33px">
      <Radio.Card>
        <Card>In the radio card</Card>
      </Radio.Card>
      <Radio.Card radius="7px">Own</Radio.Card>
    </Card>
  ));
  const alone = mounted(() => (
    <>
      <Radio.Card>Alone</Radio.Card>
      <Card>Alone</Card>
    </>
  ));
  const cornerOf = (element: Element | null) =>
    getComputedStyle(element as Element).borderTopLeftRadius;
  const [radioCard, card] = [...alone.children].map(cornerOf);
  const [first, second] = cardsIn(host);
  expect([cornerOf(first), cornerOf(second)]).toEqual([radioCard, "7px"]);
  expect(cornerOf(first.firstElementChild)).toBe(card);
});

test("a read-only radio that starts chosen takes nothing from a later radio on a page drawn in the browser", () => {
  const host = mounted(() => (
    <>
      <Radio name="day" value="morning" checked />
      <Radio name="day" value="evening" defaultChecked readOnly />
      <Radio name="pay" value="card" defaultChecked readOnly />
      <Radio name="pay" value="cash" defaultChecked />
    </>
  ));
  expect(chosenIn(host)).toEqual(["morning", "cash"]);
});

test("a read-only control keeps what its ref sets on a page drawn in the browser", () => {
  const host = mounted(() => (
    <Radio name="way" value="air" readOnly ref={(input) => (input.checked = true)} />
  ));
  expect(chosenIn(host)).toEqual(["air"]);
});

test("the dot of a chosen radio grows only while the radio is pressed, and not when it is disabled or motion is reduced", async () => {
  const host = mounted(() => (
    <>
      <Radio id="way" defaultChecked />
      <Radio id="day" defaultChecked disabled />
    </>
  ));
  const dotOf = async (radio: HTMLInputElement) => {
    await atRest();
    return getComputedStyle(radio.nextElementSibling as Element).transform;
  };
  const pressed = async (radio: HTMLInputElement) => {
    await commands.pressOn(`#${radio.id}`);
    const shown = await dotOf(radio);
    await commands.releasePress();
    return [shown, await dotOf(radio)];
  };
  onTestFinished(async () => {
    await commands.releasePress();
    await commands.emulateReducedMotion(false);
  });
  const [enabled, disabled] = radiosIn(host);
  expect(await pressed(enabled)).toEqual(["matrix(1.3333, 0, 0, 1.3333, 0, 0)", "none"]);
  expect(await pressed(disabled)).toEqual(["none", "none"]);
  await commands.emulateReducedMotion(true);
  expect(await pressed(enabled)).toEqual(["none", "none"]);
});

test("a label element beside a group of radios still names the group", () => {
  const host = mounted(() => (
    <Radio.Group label="City" labelElement="label">
      <Radio label="A" value="a" />
    </Radio.Group>
  ));
  const label = [...host.querySelectorAll("label")].find((each) => each.textContent === "City");
  expect(label?.id).toBeTruthy();
  expect(host.querySelector("[role=radiogroup]")?.getAttribute("aria-labelledby")).toBe(label?.id);
});

test("a group of radios is marked by its success until it has an error", () => {
  const [error, setError] = createSignal<string>();
  const host = mounted(() => (
    <Radio.Group label="City" success="Fine" error={error()}>
      <Radio label="A" value="a" />
    </Radio.Group>
  ));
  const marks = () => {
    const { success, error } = (host.firstElementChild as HTMLElement).dataset;
    return { success, error };
  };
  expect(marks()).toEqual({ success: "", error: undefined });
  setError("Missing");
  flush();
  expect(marks()).toEqual({ success: undefined, error: "" });
});
