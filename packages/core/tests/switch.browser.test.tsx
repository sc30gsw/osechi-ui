import { type JSX, render } from "@solidjs/web";
import { createMemo, createSignal, flush, For, Loading } from "solid-js";
import { afterEach, beforeAll, expect, onTestFinished, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { createForm } from "../../form/src/index.ts";

const { Switch } = (await import("#/dist/index.js")) as typeof Library;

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
  return { host, input: host.querySelector("input") as HTMLInputElement };
}

const inTheNextTask = () => new Promise((resolve) => setTimeout(resolve));

const switchesIn = (host: Element) => [
  ...host.querySelectorAll<HTMLInputElement>('input[role="switch"]'),
];

const onIn = (host: Element) => switchesIn(host).map((input) => input.checked);

const trackIn = (host: Element) => host.querySelector(".osechi-Switch-track") as HTMLElement;

test("an app that takes the state on change shows it, one that refuses keeps its own, and an element around hears what the press asks for", async () => {
  const [taken, setTaken] = createSignal(false);
  const heard: boolean[] = [];
  const { host } = mounted(() => (
    <form onChange={(event) => heard.push((event.target as HTMLInputElement).checked)}>
      <Switch
        label="Taken"
        checked={taken()}
        onChange={(event) => setTaken(event.currentTarget.checked)}
      />
      <Switch label="Refused" checked={false} />
    </form>
  ));
  for (const input of switchesIn(host)) {
    await userEvent.click(input);
    await inTheNextTask();
  }
  expect(onIn(host)).toEqual([true, false]);
  expect(heard).toEqual([true, true]);
});

test("Space turns a Switch over and Enter submits its form", async () => {
  const submitted = vi.fn((event: Event) => event.preventDefault());
  const { input } = mounted(() => (
    <form onSubmit={submitted}>
      <Switch label="Wi-Fi" />
      <button type="submit">Save</button>
    </form>
  ));
  input.focus();
  await userEvent.keyboard(" ");
  expect(input.checked, "Space").toBe(true);
  await userEvent.keyboard("{Enter}");
  expect([input.checked, submitted.mock.calls.length], "Enter").toEqual([true, 1]);
});

test("a readOnly Switch keeps its state for a press on it, on its label and with Space, and takes focus", async () => {
  const changed = vi.fn();
  const { host, input } = mounted(() => (
    <Switch label="Wi-Fi" readOnly defaultChecked onLabel="ON" offLabel="OFF" onChange={changed} />
  ));
  await userEvent.click(input);
  await userEvent.click(host.querySelector("label") as HTMLElement);
  input.focus();
  await userEvent.keyboard(" ");
  expect([document.activeElement === input, input.checked]).toEqual([true, true]);
  expect(trackIn(host).innerText).toBe("ON");
  expect(changed).not.toHaveBeenCalled();
});

test("a checked, a defaultChecked and a group's value that arrive later turn the switch on, with no diagnostic", async () => {
  const warned = [vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
  onTestFinished(() => {
    for (const spy of warned) spy.mockRestore();
  });
  const saved = Promise.withResolvers<boolean>();
  const { host } = mounted(() => {
    const agreed = createMemo(() => saved.promise);
    return (
      <Loading fallback="Loading">
        <Switch label="Held" checked={agreed()} onLabel="ON" />
        <Switch label="Own" defaultChecked={agreed()} onLabel="ON" />
        <Switch.Group label="Group" value={agreed() ? ["a"] : []}>
          <Switch label="A" value="a" onLabel="ON" />
        </Switch.Group>
      </Loading>
    );
  });
  saved.resolve(true);
  await expect.poll(() => onIn(host)).toEqual([true, true, true]);
  const labels = () =>
    [...host.querySelectorAll(".osechi-Switch-track")].map(
      (track) => (track as HTMLElement).innerText,
    );
  await expect.poll(labels).toEqual(["ON", "ON", "ON"]);
  for (const spy of warned) expect(spy.mock.calls).toEqual([]);
});

test("a reset of the form brings defaultChecked and its label in the track back, and leaves what an app or a group holds", async () => {
  const [on, setOn] = createSignal(false);
  const { host } = mounted(() => (
    <form>
      <Switch label="Own" defaultChecked onLabel="ON" offLabel="OFF" />
      <Switch
        label="Held"
        checked={on()}
        onChange={(event) => setOn(event.currentTarget.checked)}
      />
      <Switch.Group label="Group" defaultValue={["a"]}>
        <Switch label="A" value="a" />
        <Switch label="B" value="b" />
      </Switch.Group>
    </form>
  ));
  for (const input of switchesIn(host)) {
    await userEvent.click(input);
    await inTheNextTask();
  }
  expect([onIn(host), trackIn(host).innerText], "pressed").toEqual([
    [false, true, false, true],
    "OFF",
  ]);
  host.querySelector("form")?.reset();
  await inTheNextTask();
  flush();
  expect([onIn(host), trackIn(host).innerText], "reset").toEqual([[true, true, false, true], "ON"]);
});

test("a reset that a handler stops leaves the switch and its label as they are", async () => {
  const { host, input } = mounted(() => (
    <form onReset={(event) => event.preventDefault()}>
      <Switch label="Own" defaultChecked onLabel="ON" offLabel="OFF" />
    </form>
  ));
  await userEvent.click(input);
  host.querySelector("form")?.reset();
  await inTheNextTask();
  flush();
  expect([input.checked, trackIn(host).innerText]).toEqual([false, "OFF"]);
});

test("a disabled fieldset fades a Switch and its label as its own disabled does", () => {
  const lookOf = (view: () => JSX.Element) => {
    const { host, input } = mounted(view);
    const label = getComputedStyle(host.querySelector("label") as HTMLElement);
    return {
      opacity: [label.opacity, getComputedStyle(trackIn(host)).opacity],
      cursor: [label.cursor, getComputedStyle(input).cursor],
    };
  };
  const own = lookOf(() => <Switch label="Wi-Fi" disabled />);
  const around = lookOf(() => (
    <fieldset disabled>
      <Switch label="Wi-Fi" />
    </fieldset>
  ));
  expect(around).toEqual(own);
  expect(own).toEqual({ opacity: ["0.5", "0.5"], cursor: ["not-allowed", "not-allowed"] });
});

test("the focus ring of the keyboard shows around the track", async () => {
  const { host, input } = mounted(() => <Switch label="Wi-Fi" />);
  const ring = () => getComputedStyle(trackIn(host)).outlineStyle;
  expect(ring(), "at first").toBe("none");
  await userEvent.keyboard("{Tab}");
  expect([document.activeElement === input, ring()]).toEqual([true, "solid"]);
});

test("a press on the track and in the gap before the label turns the switch over, and one beside the text does nothing", async () => {
  const { host, input } = mounted(() => (
    <Switch label="Wi-Fi" description="A long line under the label" labelPosition="right" />
  ));
  const track = trackIn(host).getBoundingClientRect();
  const label = (host.querySelector("label") as HTMLElement).getBoundingClientRect();
  const y = track.y + track.height / 2;
  const pressAt = (x: number) => {
    const before = input.checked;
    (document.elementFromPoint(x, y) as HTMLElement).click();
    return input.checked !== before;
  };
  expect([
    pressAt(track.left + 2),
    pressAt(track.right - 2),
    pressAt(track.right + 6),
    pressAt(label.right + 200),
  ]).toEqual([true, true, true, false]);
});

test("a link in the description takes its own press and leaves the switch alone", async () => {
  const pressed = vi.fn((event: Event) => event.preventDefault());
  const { host, input } = mounted(() => (
    <Switch
      label="Wi-Fi"
      description={
        <a href="#terms" onClick={pressed}>
          Terms
        </a>
      }
    />
  ));
  await userEvent.click(host.querySelector("a") as HTMLElement);
  expect(pressed).toHaveBeenCalledOnce();
  expect(input.checked).toBe(false);
});

test("a Switch and a Switch.Group take the props of a form's field", async () => {
  const tripForm = () =>
    createForm({
      initialValues: { agrees: false, cities: ["a"] },
      validate: { agrees: (value: boolean) => (value ? null : "Agree first") },
    });
  const made: { form?: ReturnType<typeof tripForm> } = {};
  const { host } = mounted(() => {
    const form = (made.form = tripForm());
    return (
      <>
        <Switch label="Agree" {...form.getInputProps("agrees", { type: "checkbox" })} />
        <Switch.Group label="Cities" {...form.getInputProps("cities")}>
          <Switch label="A" value="a" />
          <Switch label="B" value="b" />
        </Switch.Group>
      </>
    );
  });
  made.form?.validate();
  flush();
  await expect.poll(() => host.textContent).toContain("Agree first");
  const [agree, , b] = switchesIn(host);
  await userEvent.click(agree);
  await userEvent.click(b);
  await inTheNextTask();
  expect(made.form?.getValues()).toEqual({ agrees: true, cities: ["a", "b"] });
  expect(onIn(host)).toEqual([true, true, true]);
});

test("a Switch.Group gives each value back in the type it was given in, and a Switch with none adds on", async () => {
  const heard: unknown[] = [];
  const { host } = mounted(() => (
    <Switch.Group<string | number | boolean> label="All" onChange={(next) => heard.push(next)}>
      <Switch label="One" value={1} />
      <Switch label="No" value={false} />
      <Switch label="None" />
    </Switch.Group>
  ));
  for (const input of switchesIn(host)) {
    await userEvent.click(input);
    await inTheNextTask();
  }
  expect(heard.at(-1)).toEqual([1, false, "on"]);
  expect(onIn(host)).toEqual([true, true, true]);
  expect(host.querySelector<HTMLInputElement>('input[type="hidden"]')?.value).toBe("1,false,on");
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

test.for([
  ["the app", true],
  ["its own", false],
] as const)(
  "a Switch.Group with values of %s keeps a press made while the one before it still loads",
  async ([, held]) => {
    const { Results, hold } = slowAnswers();
    const [values, setValues] = createSignal<string[]>([]);
    const heard: string[][] = [];
    const { host } = mounted(() => (
      <>
        <Switch.Group
          value={held ? values() : undefined}
          onChange={(next) => {
            heard.push(next);
            setValues(next);
          }}
        >
          <For each={["a", "b"]}>{(value) => <Switch value={value} aria-label={value} />}</For>
        </Switch.Group>
        <Results of={values().join()} />
      </>
    ));
    await settledAt(host, "");
    const answer = hold();
    for (const input of switchesIn(host)) {
      await userEvent.click(input);
      await inTheNextTask();
    }
    expect(heard).toEqual([["a"], ["a", "b"]]);
    answer();
    await settledAt(host, "a,b");
  },
);

test("a Switch of its own shows a press and its label at once while an update of its app still loads", async () => {
  const { Results, hold } = slowAnswers();
  const [on, setOn] = createSignal(false);
  const { host, input } = mounted(() => (
    <>
      <Switch
        label="Wi-Fi"
        onLabel="ON"
        offLabel="OFF"
        onChange={(event) => setOn(event.currentTarget.checked)}
      />
      <Results of={on()} />
    </>
  ));
  await settledAt(host, "false");
  const answer = hold();
  await userEvent.click(input);
  await inTheNextTask();
  expect([input.checked, trackIn(host).innerText]).toEqual([true, "ON"]);
  answer();
  await settledAt(host, "true");
});

const bothLabels = { onLabel: "ON", offLabel: "OFF" };

const stateAndLabel = (host: Element) => onIn(host).map((on) => [on, trackIn(host).innerText]);

test("the label in the track says what the input shows when defaultChecked changes and when the app stops giving checked", async () => {
  const [first, setFirst] = createSignal(false);
  const [held, setHeld] = createSignal<boolean | undefined>(true);
  const own = mounted(() => <Switch label="Own" defaultChecked={first()} {...bothLabels} />).host;
  const apps = mounted(() => <Switch label="App" checked={held()} {...bothLabels} />).host;
  setFirst(true);
  setHeld(false);
  flush();
  setHeld(undefined);
  flush();
  await inTheNextTask();
  expect(stateAndLabel(own), "defaultChecked").toEqual([[true, "ON"]]);
  expect(stateAndLabel(apps), "no checked").toEqual([[false, "OFF"]]);
});

test("the label in the track waits with the switch while an update that is no press still loads", async () => {
  const { Results, hold } = slowAnswers();
  const [on, setOn] = createSignal(false);
  const { host } = mounted(() => (
    <>
      <Switch label="Wi-Fi" checked={on()} {...bothLabels} />
      <Results of={on()} />
    </>
  ));
  await settledAt(host, "false");
  const answer = hold();
  setOn(true);
  flush();
  await inTheNextTask();
  expect(stateAndLabel(host), "loading").toEqual([[false, "OFF"]]);
  answer();
  await settledAt(host, "true");
  await inTheNextTask();
  expect(stateAndLabel(host), "loaded").toEqual([[true, "ON"]]);
});

test("the label in the track follows a reset whose event stops at the form, and one in a shadow root", async () => {
  const view = () => (
    <form onReset={(event) => event.stopPropagation()}>
      <Switch label="Own" defaultChecked {...bothLabels} />
    </form>
  );
  const shadow = mounted(() => <div />).host.attachShadow({ mode: "open" });
  cleanups.push(render(view, shadow));
  flush();
  const inThePage = mounted(view).host.querySelector("form") as HTMLFormElement;
  const inTheShadow = shadow.querySelector("form") as HTMLFormElement;
  for (const form of [inThePage, inTheShadow]) {
    form.querySelector("input")?.click();
    await inTheNextTask();
    flush();
    expect(stateAndLabel(form), "pressed").toEqual([[false, "OFF"]]);
    form.reset();
    await inTheNextTask();
    flush();
    expect(stateAndLabel(form), "reset").toEqual([[true, "ON"]]);
  }
});

test("the label in the track follows a reset of a form that took the switch in after it was made", async () => {
  const form = document.body.appendChild(document.createElement("form"));
  const { host } = mounted(() => <Switch label="Own" defaultChecked {...bothLabels} />);
  form.append(host);
  host.querySelector("input")?.click();
  await inTheNextTask();
  form.reset();
  await inTheNextTask();
  flush();
  expect(stateAndLabel(host)).toEqual([[true, "ON"]]);
  form.remove();
});

test("an icon as the label stands in the middle of the track's height", () => {
  const icon = () => (
    <svg width="10" height="10" viewBox="0 0 10 10">
      <circle cx="5" cy="5" r="5" />
    </svg>
  );
  const { host } = mounted(() => <Switch label="Night" size="xl" offLabel={icon()} />);
  const middle = (element: Element) => {
    const { y, height } = element.getBoundingClientRect();
    return y + height / 2;
  };
  expect(middle(host.querySelector("svg") as Element)).toBeCloseTo(middle(trackIn(host)), 0);
});

test("the label in the track follows a reset of the form that the form prop names after the last press", async () => {
  const [form, setForm] = createSignal("first");
  const { host } = mounted(() => (
    <>
      <form id="first" />
      <form id="second" />
      <Switch label="Own" form={form()} defaultChecked {...bothLabels} />
    </>
  ));
  host.querySelector("input")?.click();
  await inTheNextTask();
  setForm("second");
  flush();
  host.querySelector<HTMLFormElement>("#second")?.reset();
  await inTheNextTask();
  flush();
  expect(stateAndLabel(host)).toEqual([[true, "ON"]]);
});

test("the track shows one label, of one element or several, whatever display its part is given, and the other after each press", async () => {
  const { host, input } = mounted(() => (
    <Switch
      label="Wi-Fi"
      onLabel={[<b>O</b>, <b>N</b>]}
      offLabel={<i>OFF</i>}
      styles={{ trackLabel: { display: "flex" } }}
    />
  ));
  const shown = [trackIn(host).innerText];
  for (const _ of [1, 2, 3]) {
    await userEvent.click(input);
    await inTheNextTask();
    flush();
    shown.push(trackIn(host).innerText.replace(/\s/g, ""));
  }
  expect(shown).toEqual(["OFF", "ON", "OFF", "ON"]);
});
