import { type JSX, render } from "@solidjs/web";
import { createMemo, createSignal, flush, For, Loading, Show } from "solid-js";
import { afterEach, beforeAll, expect, onTestFinished, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { createForm } from "../../form/src/index.ts";

const { Card, Checkbox, Paper } = (await import("#/dist/index.js")) as typeof Library;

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
  return { host, box: host.querySelector("input") as HTMLInputElement };
}

const inTheNextTask = () => new Promise((resolve) => setTimeout(resolve));

const boxesIn = (host: Element) => [
  ...host.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'),
];

test("an element around a Checkbox hears the state a real press asks for, and a box whose app refuses it is then as it was", async () => {
  const heard: boolean[] = [];
  const { box } = mounted(() => (
    <form onChange={(event) => heard.push((event.target as HTMLInputElement).checked)}>
      <Checkbox label="Agree" checked={false} />
    </form>
  ));
  await userEvent.click(box);
  await inTheNextTask();
  expect(heard).toEqual([true]);
  expect(box.checked).toBe(false);
});

test("an app that takes the state on change shows it, from its own handler or from one around the box", async () => {
  const [own, setOwn] = createSignal(false);
  const [around, setAround] = createSignal(false);
  const { host } = mounted(() => (
    <div onChange={(event) => setAround((event.target as HTMLInputElement).checked)}>
      <Checkbox
        label="Own"
        checked={own()}
        onChange={(event) => setOwn(event.currentTarget.checked)}
      />
      <Checkbox label="Around" checked={around()} />
    </div>
  ));
  for (const box of boxesIn(host)) {
    await userEvent.click(box);
    await inTheNextTask();
    expect(box.checked, "ticked").toBe(true);
    await userEvent.click(box);
    await inTheNextTask();
    expect(box.checked, "taken away").toBe(false);
  }
});

test.for([undefined, null])(
  "a checked that goes to %s leaves the box as it is, and the box is then the user's",
  async (none) => {
    const [checked, setChecked] = createSignal<boolean | null | undefined>(true);
    const { box } = mounted(() => <Checkbox label="Agree" checked={checked() as boolean} />);
    setChecked(none);
    flush();
    expect(box.checked, "dropped").toBe(true);
    await userEvent.click(box);
    await inTheNextTask();
    expect(box.checked, "pressed").toBe(false);
  },
);

test("a checked and a defaultChecked that arrive later tick the box, with no diagnostic", async () => {
  const warned = [vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
  onTestFinished(() => {
    for (const spy of warned) spy.mockRestore();
  });
  const saved = Promise.withResolvers<boolean>();
  const { host } = mounted(() => {
    const agreed = createMemo(() => saved.promise);
    return (
      <Loading fallback="Loading">
        <Checkbox label="Held" checked={agreed()} />
        <Checkbox label="Own" defaultChecked={agreed()} />
        <Checkbox.Group label="Group" value={agreed() ? ["a"] : []}>
          <Checkbox label="A" value="a" />
        </Checkbox.Group>
      </Loading>
    );
  });
  saved.resolve(true);
  await expect.poll(() => boxesIn(host).map((box) => box.checked)).toEqual([true, true, true]);
  for (const spy of warned) expect(spy.mock.calls).toEqual([]);
});

test("a press that takes the box off the page reads the state of its app no more", async () => {
  const errors = vi.fn((event: ErrorEvent) => event.preventDefault());
  window.addEventListener("error", errors);
  onTestFinished(() => window.removeEventListener("error", errors));
  const [user, setUser] = createSignal<{ agrees: boolean } | undefined>({ agrees: false });
  const { host, box } = mounted(() => (
    <Show when={user()}>
      {(held) => (
        <Checkbox label="Agree" checked={held().agrees} onChange={() => setUser(undefined)} />
      )}
    </Show>
  ));
  await userEvent.click(box);
  await inTheNextTask();
  expect(host.querySelector("input"), "it left").toBeNull();
  expect(errors).not.toHaveBeenCalled();
});

test("a reset of the form brings defaultChecked back, and leaves what an app or a group holds", async () => {
  const [agrees, setAgrees] = createSignal(false);
  const { host } = mounted(() => (
    <form>
      <Checkbox label="Own" defaultChecked />
      <Checkbox
        label="Held"
        checked={agrees()}
        onChange={(event) => setAgrees(event.currentTarget.checked)}
      />
      <Checkbox.Group label="Group" defaultValue={["a"]}>
        <Checkbox label="A" value="a" />
        <Checkbox label="B" value="b" />
      </Checkbox.Group>
    </form>
  ));
  for (const box of boxesIn(host)) {
    await userEvent.click(box);
    await inTheNextTask();
  }
  const ticked = () => boxesIn(host).map((box) => box.checked);
  expect(ticked(), "pressed").toEqual([false, true, false, true]);
  host.querySelector("form")?.reset();
  await inTheNextTask();
  expect(ticked(), "reset").toEqual([true, true, false, true]);
});

test("a readOnly box keeps its state for a press on it, on its label and with Space, and takes focus", async () => {
  const changed = vi.fn();
  const { host, box } = mounted(() => (
    <Checkbox label="Agree" readOnly defaultChecked onChange={changed} />
  ));
  await userEvent.click(box);
  await userEvent.click(host.querySelector("label") as HTMLElement);
  box.focus();
  await userEvent.keyboard(" ");
  expect([document.activeElement === box, box.checked, box.indeterminate]).toEqual([
    true,
    true,
    false,
  ]);
  expect(changed).not.toHaveBeenCalled();
});

test("Space and Enter each toggle a Checkbox.Card once, and neither submits the form around it", async () => {
  const heard: boolean[] = [];
  const submitted = vi.fn((event: Event) => event.preventDefault());
  const { host } = mounted(() => (
    <form onSubmit={submitted}>
      <Checkbox.Card onChange={(checked) => heard.push(checked)}>Tokyo</Checkbox.Card>
    </form>
  ));
  const card = host.querySelector("button") as HTMLButtonElement;
  card.focus();
  await userEvent.keyboard(" ");
  await userEvent.keyboard("{Enter}");
  expect(heard).toEqual([true, false]);
  expect(submitted).not.toHaveBeenCalled();
});

test("a partly checked box stays as the press left it while the app changes another prop", async () => {
  const [props, setProps] = createSignal({ indeterminate: true, title: "before" });
  const { box } = mounted(() => <Checkbox label="All" {...props()} />);
  expect(box.indeterminate, "at first").toBe(true);
  await userEvent.click(box);
  setProps({ indeterminate: true, title: "after" });
  flush();
  expect([box.title, box.checked, box.indeterminate]).toEqual(["after", true, false]);
});

const lookOf = (host: Element) => {
  const [label, box] = [host.querySelector("label"), host.querySelector("input")] as [
    HTMLElement,
    HTMLElement,
  ];
  return {
    label: getComputedStyle(label).opacity,
    box: getComputedStyle(box.parentElement as HTMLElement).opacity,
    cursors: [getComputedStyle(label).cursor, getComputedStyle(box).cursor],
  };
};

test("a disabled fieldset fades a Checkbox and its label as its own disabled does", () => {
  const own = lookOf(mounted(() => <Checkbox label="Agree" disabled />).host);
  const around = lookOf(
    mounted(() => (
      <fieldset disabled>
        <Checkbox label="Agree" />
      </fieldset>
    )).host,
  );
  expect(around).toEqual(own);
  expect(own).toEqual({ label: "0.5", box: "0.5", cursors: ["not-allowed", "not-allowed"] });
});

test("a required box takes the error's line once the user has ticked it and taken the tick away, unless withErrorStyles is off", async () => {
  const { host } = mounted(() => (
    <>
      <Checkbox label="Marked" error />
      <Checkbox label="Required" required />
      <Checkbox label="Unmarked" required withErrorStyles={false} />
    </>
  ));
  const boxes = boxesIn(host);
  const lines = () => boxes.map((box) => getComputedStyle(box).outlineWidth);
  expect(lines(), "at first").toEqual(["1px", "0px", "0px"]);
  for (const box of boxes.slice(1)) {
    await userEvent.click(box);
    await userEvent.click(box);
    box.blur();
  }
  expect(lines(), "taken away").toEqual(["1px", "1px", "0px"]);
});

test("a required box nobody touched takes the error's line once the form is submitted", async () => {
  const { host, box } = mounted(() => (
    <form>
      <Checkbox label="Required" required />
      <button type="submit">Send</button>
    </form>
  ));
  box.addEventListener("invalid", (event) => event.preventDefault());
  expect(getComputedStyle(box).outlineWidth, "at first").toBe("0px");
  await userEvent.click(host.querySelector("button") as HTMLElement);
  expect(getComputedStyle(box).outlineWidth, "submitted").toBe("1px");
});

test("a press between a box and its label reaches the box", async () => {
  const { host, box } = mounted(() => <Checkbox label="Agree" />);
  const edge = box.getBoundingClientRect();
  for (const [place, x] of [
    ["beside the box", edge.right + 3],
    ["in the gap", edge.right + 8],
  ] as const) {
    const before = box.checked;
    (document.elementFromPoint(x, edge.y + edge.height / 2) as HTMLElement).click();
    expect(box.checked, place).toBe(!before);
  }
  expect(host.querySelector("label")?.textContent).toBe("Agree");
});

test("a Checkbox and a Checkbox.Group take the props of a form's field", async () => {
  const made: { form?: ReturnType<typeof tripForm> } = {};
  const tripForm = () =>
    createForm({
      initialValues: { agrees: false, cities: ["a"] },
      validate: { agrees: (value: boolean) => (value ? null : "Agree first") },
    });
  const { host } = mounted(() => {
    const form = (made.form = tripForm());
    return (
      <>
        <Checkbox label="Agree" {...form.getInputProps("agrees", { type: "checkbox" })} />
        <Checkbox.Group label="Cities" {...form.getInputProps("cities")}>
          <Checkbox label="A" value="a" />
          <Checkbox label="B" value="b" />
        </Checkbox.Group>
      </>
    );
  });
  made.form?.validate();
  flush();
  await expect.poll(() => host.textContent).toContain("Agree first");
  const [agree, , b] = boxesIn(host);
  await userEvent.click(agree);
  await userEvent.click(b);
  await inTheNextTask();
  expect(made.form?.getValues()).toEqual({ agrees: true, cities: ["a", "b"] });
  expect(boxesIn(host).map((box) => box.checked)).toEqual([true, true, true]);
});

test("the messages of a Checkbox take its own classes and not those of the group around it", () => {
  const { host } = mounted(() => (
    <Checkbox.Group
      label="Cities"
      description="Pick"
      classes={{ description: "group-description" }}
    >
      <Checkbox
        label="A"
        value="a"
        description="Hint"
        classes={{ description: "box-description" }}
      />
    </Checkbox.Group>
  ));
  const texts = (name: string) =>
    [...host.querySelectorAll(`.${name}`)].map((each) => each.textContent);
  expect([texts("group-description"), texts("box-description")]).toEqual([["Pick"], ["Hint"]]);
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

const settledAt = (host: Element, text: string) =>
  expect.poll(() => host.querySelector("output")?.textContent).toBe(text);

const groupsOfTwo = [
  ["boxes and values of the app", true, false],
  ["boxes and values of its own", false, false],
  ["cards and values of the app", true, true],
  ["cards and values of its own", false, true],
] as const;

test.for(groupsOfTwo)(
  "a Checkbox.Group with %s keeps a press made while the one before it still loads",
  async ([, held, cards]) => {
    const { Results, hold } = slowAnswers();
    const [values, setValues] = createSignal<string[]>([]);
    const heard: string[][] = [];
    const { host } = mounted(() => (
      <>
        <Checkbox.Group
          value={held ? values() : undefined}
          onChange={(next) => {
            heard.push(next);
            setValues(next);
          }}
        >
          <For each={["a", "b"]}>
            {(value) =>
              cards ? (
                <Checkbox.Card value={value}>{value}</Checkbox.Card>
              ) : (
                <Checkbox value={value} aria-label={value} />
              )
            }
          </For>
        </Checkbox.Group>
        <Results of={values().join()} />
      </>
    ));
    await settledAt(host, "");
    const answer = hold();
    for (const control of host.querySelectorAll<HTMLElement>('input[type="checkbox"], button')) {
      await userEvent.click(control);
      await inTheNextTask();
    }
    expect(heard).toEqual([["a"], ["a", "b"]]);
    answer();
    await settledAt(host, "a,b");
  },
);

test("a Checkbox.Card of its own takes a second press back while the first still loads", async () => {
  const { Results, hold } = slowAnswers();
  const [shown, setShown] = createSignal(false);
  const heard: boolean[] = [];
  const { host } = mounted(() => (
    <>
      <Checkbox.Card
        onChange={(next) => {
          heard.push(next);
          setShown(next);
        }}
      >
        Tokyo
      </Checkbox.Card>
      <Results of={shown()} />
    </>
  ));
  await settledAt(host, "false");
  hold();
  const card = host.querySelector("button") as HTMLButtonElement;
  await userEvent.click(card);
  await inTheNextTask();
  await userEvent.click(card);
  expect(heard).toEqual([true, false]);
});

test("a Checkbox.Card whose app refuses it asks for the same state at each press while the app loads", async () => {
  const { Results, hold } = slowAnswers();
  const heard: boolean[] = [];
  const [presses, setPresses] = createSignal(0);
  const { host } = mounted(() => (
    <>
      <Checkbox.Card
        checked={false}
        onChange={(next) => {
          heard.push(next);
          setPresses(heard.length);
        }}
      >
        Tokyo
      </Checkbox.Card>
      <Results of={presses()} />
    </>
  ));
  await settledAt(host, "0");
  const answer = hold();
  const card = host.querySelector("button") as HTMLButtonElement;
  for (const _ of [1, 2, 3]) {
    await userEvent.click(card);
    await inTheNextTask();
  }
  expect(heard).toEqual([true, true, true]);
  answer();
  await settledAt(host, "3");
  expect(card.getAttribute("aria-checked")).toBe("false");
});

test("a box and a box of a group stay ticked while the update of the app that took the tick loads", async () => {
  const { Results, hold } = slowAnswers();
  const [agrees, setAgrees] = createSignal(false);
  const [cities, setCities] = createSignal<string[]>([]);
  const { host } = mounted(() => (
    <>
      <Checkbox
        label="Agree"
        checked={agrees()}
        onChange={(event) => setAgrees(event.currentTarget.checked)}
      />
      <Checkbox.Group label="Cities" value={cities()} onChange={(next) => setCities(next)}>
        <Checkbox label="A" value="a" />
      </Checkbox.Group>
      <Checkbox label="Refused" checked={false} />
      <Results of={`${agrees()} ${cities().join()}`} />
    </>
  ));
  await settledAt(host, "false ");
  const answer = hold();
  const ticked = () => boxesIn(host).map((box) => box.checked);
  for (const box of boxesIn(host)) {
    await userEvent.click(box);
    await inTheNextTask();
  }
  expect(ticked(), "while it loads").toEqual([true, true, false]);
  answer();
  await settledAt(host, "true a");
  expect(ticked(), "loaded").toEqual([true, true, false]);
});

type Trip = { readonly agrees: boolean; readonly cities: string[] };

const removable: readonly (readonly [
  string,
  (trip: () => Trip, leave: () => void) => JSX.Element,
])[] = [
  ["a box", (trip, leave) => <Checkbox label="A" checked={trip().agrees} onChange={leave} />],
  [
    "a box of a group",
    (trip, leave) => (
      <Checkbox.Group value={trip().cities} onChange={leave}>
        <Checkbox label="A" value="a" />
      </Checkbox.Group>
    ),
  ],
  [
    "a card",
    (trip, leave) => (
      <Checkbox.Card checked={trip().agrees} onChange={leave}>
        A
      </Checkbox.Card>
    ),
  ],
  [
    "a card of a group",
    (trip, leave) => (
      <Checkbox.Group value={trip().cities} onChange={leave}>
        <Checkbox.Card value="a">A</Checkbox.Card>
      </Checkbox.Group>
    ),
  ],
];

test.for(removable)(
  "%s whose press takes it off the page once the app has loaded takes another press meanwhile, with no error",
  async ([, control]) => {
    const errors = errorsOfThePage();
    const { Results, hold } = slowAnswers();
    const [trip, setTrip] = createSignal<Trip | undefined>({ agrees: false, cities: [] });
    const leave = vi.fn(() => setTrip(undefined));
    const { host } = mounted(() => (
      <>
        <Show when={trip()}>{(held) => control(held, leave)}</Show>
        <Results of={!trip()} />
      </>
    ));
    await settledAt(host, "false");
    const answer = hold();
    const pressed = host.querySelector('input[type="checkbox"], button') as HTMLElement;
    for (const times of [1, 2]) {
      await userEvent.click(pressed);
      await inTheNextTask();
      expect(leave).toHaveBeenCalledTimes(times);
      expect(pressed.isConnected, "while it loads").toBe(true);
    }
    answer();
    await settledAt(host, "true");
    expect(pressed.isConnected, "loaded").toBe(false);
    expect(errors).not.toHaveBeenCalled();
  },
);

test.for(groupsOfTwo)(
  "a Checkbox.Group with %s keeps both of two presses made at once, by a script and from a handler",
  async ([, held, cards]) => {
    for (const from of ["a script", "a handler"]) {
      const [values, setValues] = createSignal<string[]>([]);
      const heard = vi.fn();
      const { host } = mounted(() => {
        const pressTheNext = () => {
          if (from === "a handler") controls()[1]?.click();
        };
        return (
          <Checkbox.Group
            value={held ? values() : undefined}
            onChange={(next) => {
              heard(next);
              setValues(next);
            }}
          >
            <Show
              when={cards}
              fallback={
                <>
                  <Checkbox value="a" aria-label="a" onChange={pressTheNext} />
                  <Checkbox value="b" aria-label="b" />
                </>
              }
            >
              <Checkbox.Card value="a" onChange={pressTheNext}>
                a
              </Checkbox.Card>
              <Checkbox.Card value="b">b</Checkbox.Card>
            </Show>
          </Checkbox.Group>
        );
      });
      const controls = () => [
        ...host.querySelectorAll<HTMLElement>('input[type="checkbox"], button'),
      ];
      for (const control of from === "a script" ? controls() : controls().slice(0, 1)) {
        control.click();
      }
      await inTheNextTask();
      expect(heard.mock.calls.flat(), from).toEqual([["a"], ["a", "b"]]);
      expect(
        controls().map((control) => control.matches(':checked, [aria-checked="true"]')),
        from,
      ).toEqual([true, true]);
    }
  },
);

test("two presses at once on one Checkbox.Card bring it back", () => {
  const heard: boolean[] = [];
  const { host } = mounted(() => (
    <Checkbox.Card onChange={(next) => heard.push(next)}>Tokyo</Checkbox.Card>
  ));
  const card = host.querySelector("button") as HTMLButtonElement;
  card.click();
  card.click();
  flush();
  expect(heard).toEqual([true, false]);
  expect(card.getAttribute("aria-checked")).toBe("false");
});

test("a value of no characters stays the value of its box, in a group and in a form", async () => {
  const heard: string[][] = [];
  const { host } = mounted(() => (
    <form>
      <Checkbox.Group defaultValue={[""]} onChange={(next) => heard.push(next)}>
        <Checkbox label="None" value="" />
      </Checkbox.Group>
      <Checkbox label="Alone" name="alone" value="" defaultChecked />
    </form>
  ));
  const [inTheGroup] = boxesIn(host);
  await userEvent.click(inTheGroup);
  await inTheNextTask();
  expect(heard).toEqual([[]]);
  expect(inTheGroup.checked).toBe(false);
  expect(new FormData(host.querySelector("form") as HTMLFormElement).get("alone")).toBe("");
});

test('a box with no value stands for "on" in its group, and can be taken back at the limit', async () => {
  const { host, box } = mounted(() => (
    <form>
      <Checkbox.Group name="choices" maxSelectedValues={1}>
        <Checkbox label="Any" />
      </Checkbox.Group>
    </form>
  ));
  const sent = () => new FormData(host.querySelector("form") as HTMLFormElement).get("choices");
  await userEvent.click(box);
  await inTheNextTask();
  expect({ ticked: box.checked, disabled: box.disabled, sent: sent() }).toEqual({
    ticked: true,
    disabled: false,
    sent: "on",
  });
  await userEvent.click(box);
  await inTheNextTask();
  expect({ ticked: box.checked, sent: sent() }).toEqual({ ticked: false, sent: "" });
});

test("a box is a checkbox whatever type attributes gives its input", () => {
  const type: PropertyKey = "type";
  const { box } = mounted(() => <Checkbox label="A" attributes={{ input: { [type]: "radio" } }} />);
  expect(box.type).toBe("checkbox");
});

function errorsOfThePage() {
  const errors = vi.fn((event: ErrorEvent) => event.preventDefault());
  window.addEventListener("error", errors);
  onTestFinished(() => window.removeEventListener("error", errors));
  return errors;
}

test("a box whose app throws on change is then as the app has it", async () => {
  const errors = errorsOfThePage();
  const { box } = mounted(() => (
    <Checkbox
      label="Agree"
      checked={false}
      onChange={() => {
        throw new Error("refused");
      }}
    />
  ));
  await userEvent.click(box);
  await inTheNextTask();
  expect(errors).toHaveBeenCalledOnce();
  expect(box.checked).toBe(false);
});

test("a handler that takes a box or a card off the page at once still lets the group hear the press", async () => {
  const errors = errorsOfThePage();
  const heard = vi.fn();
  const [trip, setTrip] = createSignal<{ city: string; heard: typeof heard } | undefined>();
  const start = () => {
    setTrip({ city: "a", heard });
    flush();
  };
  const leave = () => {
    setTrip(undefined);
    flush();
  };
  const { host } = mounted(() => (
    <>
      <Checkbox.Group onChange={leave}>
        <Show when={trip()}>
          {(held) => <Checkbox label="A" value={held().city} onChange={held().heard} />}
        </Show>
      </Checkbox.Group>
      <Checkbox.Group onChange={heard}>
        <Show when={trip()}>
          {(held) => (
            <Checkbox.Card value={held().city} onClick={leave}>
              A
            </Checkbox.Card>
          )}
        </Show>
      </Checkbox.Group>
    </>
  ));
  start();
  await userEvent.click(boxesIn(host)[0]);
  expect(heard, "the box").toHaveBeenCalledOnce();
  start();
  heard.mockClear();
  await userEvent.click(host.querySelector("button") as HTMLElement);
  expect(heard.mock.calls, "the card").toEqual([[["a"]]]);
  await inTheNextTask();
  expect(errors).not.toHaveBeenCalled();
});

test("a group whose app refuses a press asks for the same values again while something else of the app loads", async () => {
  const { Results, hold } = slowAnswers();
  const [presses, setPresses] = createSignal(0);
  const heard: string[][] = [];
  const { host } = mounted(() => (
    <>
      <Checkbox.Group
        value={[]}
        onChange={(next) => {
          heard.push(next);
          setPresses((count) => count + 1);
        }}
      >
        <Checkbox label="A" value="a" />
        <Checkbox label="B" value="b" />
      </Checkbox.Group>
      <Results of={presses()} />
    </>
  ));
  await settledAt(host, "0");
  hold();
  for (const box of boxesIn(host)) {
    await userEvent.click(box);
    await inTheNextTask();
  }
  expect(heard).toEqual([["a"], ["b"]]);
});

test("a Checkbox.Card in a Card keeps its own corner, whatever --card-radius is around it, and gives none back", async () => {
  const { host } = mounted(() => (
    <div style={{ "--card-radius": "40px" }}>
      <Card radius="33px" style={{ "--card-radius": "41px" }}>
        <Checkbox.Card>
          <Card>In the checkbox card</Card>
        </Checkbox.Card>
        <Checkbox.Card radius="7px">
          <Paper radius="5px">In the checkbox card</Paper>
        </Checkbox.Card>
        <Checkbox.Card>After</Checkbox.Card>
      </Card>
      <Checkbox.Card>Beside</Checkbox.Card>
    </div>
  ));
  const { host: alone } = mounted(() => (
    <>
      <Checkbox.Card>Alone</Checkbox.Card>
      <Card>Alone</Card>
    </>
  ));
  const cornerOf = (element: Element | null) =>
    getComputedStyle(element as Element).borderTopLeftRadius;
  const [checkboxCard, card] = [...alone.children].map(cornerOf);
  const [first, second, after, beside] = host.querySelectorAll('[role="checkbox"]');

  expect([first, second, after, beside].map(cornerOf)).toEqual([
    checkboxCard,
    "7px",
    checkboxCard,
    checkboxCard,
  ]);
  expect(cornerOf(first.closest("div"))).toBe("33px");
  expect(cornerOf(first.firstElementChild)).toBe(card);
  expect(cornerOf(second.firstElementChild)).toBe("5px");
});

test("the description and the error of a Checkbox are written in its own size", () => {
  const { host } = mounted(() => (
    <Checkbox label="Agree" size="xl" description="To the terms" error="Needed" />
  ));
  const sizeOf = (text: string) => {
    const message = [...host.querySelectorAll("p")].find((found) => found.textContent === text);
    return message && getComputedStyle(message).fontSize;
  };
  expect({ description: sizeOf("To the terms"), error: sizeOf("Needed") }).toEqual({
    description: "18px",
    error: "18px",
  });
});

test("a Checkbox.Card with no value in a group is pressed without the group hearing of it", () => {
  const heard: unknown[] = [];
  const { host } = mounted(() => (
    <Checkbox.Group onChange={(values) => heard.push(values)}>
      <Checkbox.Card>Tokyo</Checkbox.Card>
    </Checkbox.Group>
  ));
  host.querySelector("button")?.click();
  flush();
  expect(heard).toEqual([]);
});

test("a Checkbox.Card with a value and no group around it takes a press", () => {
  const heard: boolean[] = [];
  const { host } = mounted(() => (
    <Checkbox.Card value="tokyo" onChange={(checked) => heard.push(checked)}>
      Tokyo
    </Checkbox.Card>
  ));
  host.querySelector("button")?.click();
  flush();
  expect(heard).toEqual([true]);
});
