import type { JSX } from "@solidjs/web";
import { createSignal, Errored, flush, For, onCleanup, Show, untrack } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { commands, userEvent } from "vite-plus/test/browser";
import { library, shown } from "#/tests/popover-pages.tsx";

const { Stepper } = library;

type Page = ReturnType<typeof shown>;

const labels = ({ host }: Page) =>
  [...host.querySelectorAll("button")].map(({ textContent }) => textContent);
const active = ({ host }: Page) => host.querySelector('[aria-current="step"]')?.textContent;

function contentsOf() {
  const said: string[] = [];
  const Content = (props: { readonly name: string }) => {
    const name = untrack(() => props.name);
    said.push(`made ${name}`);
    onCleanup(() => said.push(`gone ${name}`));
    return <input aria-label={props.name} />;
  };
  return { Content, taken: () => said.splice(0) };
}

test("steps that are inserted, moved and removed keep the order of the app, their elements, and the content that was typed in", async () => {
  const { Content, taken } = contentsOf();
  const [names, setNames] = createSignal(["a", "b", "c"]);
  const [at, setAt] = createSignal(1);
  using page = shown(() => (
    <Stepper active={at()} onActiveChange={(next) => setAt(next)}>
      <For each={names()}>
        {(name) => (
          <Stepper.Step label={name}>
            <Content name={name} />
          </Stepper.Step>
        )}
      </For>
    </Stepper>
  ));
  const field = () => page.host.querySelector("input");
  const change = (next: string[], index: number) => {
    setNames(next);
    setAt(index);
    flush();
  };
  expect(taken()).toEqual(["made b"]);
  const [first, second, third] = page.host.querySelectorAll("button");
  const typed = field();
  await userEvent.fill(typed as HTMLElement, "typed");

  change(["a", "new", "b", "c"], 2);
  await expect.poll(() => labels(page)).toEqual(["a", "new", "3b", "4c"]);
  expect(active(page)).toBe("3b");
  expect(field()).toBe(typed);
  expect(field()?.value).toBe("typed");
  expect(taken(), "a step inserted before the active one").toEqual([]);

  change(["c", "b", "a"], 1);
  await expect.poll(() => labels(page)).toEqual(["c", "2b", "3a"]);
  expect([...page.host.querySelectorAll("button")]).toEqual([third, second, first]);
  expect(field()?.value).toBe("typed");
  expect(taken(), "steps that change places around it").toEqual([]);

  change(["c", "a"], 1);
  expect(active(page)).toBe("2a");
  expect(taken().toSorted(), "the active step removed").toEqual(["gone b", "made a"]);
});

test("the content of a step is disposed when another step becomes active, once each, and with the Stepper", async () => {
  const { Content, taken } = contentsOf();
  const [there, setThere] = createSignal(true);
  using page = shown(() => (
    <Show when={there()}>
      <Stepper>
        <Stepper.Step label="a">
          <Content name="a" />
        </Stepper.Step>
        <Stepper.Step label="b">
          <Content name="b" />
        </Stepper.Step>
        <Stepper.Completed>
          <Content name="end" />
        </Stepper.Completed>
      </Stepper>
    </Show>
  ));
  const [, second] = page.host.querySelectorAll("button");
  expect(taken()).toEqual(["made a"]);
  await userEvent.click(second);
  await expect.poll(() => active(page)).toBe("2b");
  expect(taken().toSorted()).toEqual(["gone a", "made b"]);
  setThere(false);
  flush();
  expect(taken()).toEqual(["gone b"]);
});

test("a step written in a component, a fragment, a Show or a context of the app is a step like the others", async () => {
  const Mine = (props: { readonly name: string }) => (
    <Stepper.Step label={props.name}>{`Content of ${props.name}`}</Stepper.Step>
  );
  const [there, setThere] = createSignal(false);
  using page = shown(() => (
    <Stepper>
      <Mine name="a" />
      <>
        <Stepper.Step label="b">Content of b</Stepper.Step>
        <Show when={there()}>
          <Mine name="c" />
        </Show>
      </>
      {there() ? null : false}
      <Mine name="d" />
    </Stepper>
  ));
  expect(labels(page)).toEqual(["1a", "2b", "3d"]);
  setThere(true);
  flush();
  expect(labels(page)).toEqual(["1a", "2b", "3c", "4d"]);
  await userEvent.click(page.host.querySelectorAll("button")[2]);
  await expect
    .poll(() => page.host.querySelector(".osechi-Stepper-content")?.textContent)
    .toBe("Content of c");
});

test("a step that is written once and shown again and again is drawn once, and what it drew before is disposed", () => {
  const { Content, taken } = contentsOf();
  const [on, setOn] = createSignal(true);
  const Kept = () => {
    const step = (
      <Stepper.Step
        label={
          <>
            b<Content name="label" />
          </>
        }
      >
        <Content name="content" />
      </Stepper.Step>
    );
    return <Show when={on()}>{step}</Show>;
  };
  using page = shown(() => (
    <Stepper defaultActive={0}>
      <Kept />
    </Stepper>
  ));
  expect(taken().toSorted()).toEqual(["made content", "made label"]);
  for (const _ of ["once", "twice", "three times"]) {
    setOn(false);
    flush();
    expect(taken().toSorted()).toEqual(["gone content", "gone label"]);
    expect(page.host.querySelectorAll("button, input")).toHaveLength(0);
    setOn(true);
    flush();
    expect(taken().toSorted()).toEqual(["made content", "made label"]);
    expect(page.host.querySelectorAll('input[aria-label="label"]')).toHaveLength(1);
    expect(page.host.querySelectorAll('input[aria-label="content"]')).toHaveLength(1);
  }
});

test("white space between steps is no step", () => {
  using page = shown(() => (
    <Stepper>
      <Stepper.Step label="a" /> {"\n  "}
      <Stepper.Step label="b" />
    </Stepper>
  ));
  expect(page.host.querySelectorAll('[role="listitem"]')).toHaveLength(2);
});

const inAnElement = {
  "alone in an element": () => (
    <div>
      <Stepper.Step label="a" />
    </div>
  ),
  "beside another in an element": () => (
    <div>
      <Stepper.Step label="a" />
      <Stepper.Step label="b" />
    </div>
  ),
  "from a For in an element": () => (
    <div>
      <For each={["a", "b"]}>{(name) => <Stepper.Step label={name} />}</For>
    </div>
  ),
  "in the label of another": () => <Stepper.Step label={<Stepper.Step label="b" />} />,
  "a Stepper.Completed in an element": () => (
    <div>
      <Stepper.Completed>End</Stepper.Completed>
    </div>
  ),
};

test.for(Object.entries(inAnElement))(
  "a step that is %s is reported by its name, and the page goes on",
  ([, Misplaced]) => {
    const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
    using _ = { [Symbol.dispose]: () => warned.mockRestore() };
    using page = shown(() => (
      <Stepper>
        <Misplaced />
        <Stepper.Step label="right" />
      </Stepper>
    ));
    expect(labels(page).at(-1)).toBe("2right");
    const said = warned.mock.calls.map(([message]) => String(message));
    expect(said).not.toEqual([]);
    for (const message of said) {
      expect(message).toMatch(/^\[osechi\] Stepper\.(?:Step|Completed) .*element/);
    }
  },
);

test.for([
  "short labels",
  "a long word, wrapped",
  "a long word below",
  "a long word below, on one line",
  "a long word in a vertical stepper",
] as const)("at 320 pixels the steps break only a word that has no line to itself: %s", (what) => {
  const long = "Donaudampfschifffahrtsgesellschaftskapitaensmuetze";
  const names = what === "short labels" ? ["Account", "Address", "Payment", "Done"] : [long, "b"];
  using page = shown(() => (
    <div style={{ width: "320px" }}>
      <Stepper
        wrap={what !== "short labels" && what !== "a long word below, on one line"}
        orientation={what === "a long word in a vertical stepper" ? "vertical" : "horizontal"}
        labelPosition={what.startsWith("a long word below") ? "bottom" : "right"}
      >
        <For each={names}>{(name) => <Stepper.Step label={name} />}</For>
      </Stepper>
    </div>
  ));
  const texts = [...page.host.querySelectorAll<HTMLElement>(".osechi-StepperStep-stepLabel")];
  const linesOf = (text: HTMLElement) => {
    const range = document.createRange();
    range.selectNodeContents(text);
    return new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size;
  };
  if (what === "short labels") {
    expect(texts.map(linesOf)).toEqual([1, 1, 1, 1]);
    return;
  }
  const { right } = (page.host.firstElementChild as Element).getBoundingClientRect();
  expect(linesOf(texts[0])).toBeGreaterThan(1);
  for (const text of texts) {
    const range = document.createRange();
    range.selectNodeContents(text);
    expect(range.getBoundingClientRect().right).toBeLessThanOrEqual(right + 1);
  }
});

const Broken = (): JSX.Element => {
  throw new Error("broken content");
};

const caught = (error: () => unknown) => <p data-testid="caught">{String(error())}</p>;

test.for([
  [
    "around the Stepper",
    () => (
      <Errored fallback={caught}>
        <Stepper>
          <Stepper.Step label="a">fine</Stepper.Step>
          <Stepper.Step label="b">
            <Broken />
          </Stepper.Step>
        </Stepper>
      </Errored>
    ),
    [],
  ],
  [
    "inside the content of the step",
    () => (
      <Stepper>
        <Stepper.Step label="a">fine</Stepper.Step>
        <Stepper.Step label="b">
          <Errored fallback={caught}>
            <Broken />
          </Errored>
        </Stepper.Step>
      </Stepper>
    ),
    ["a", "2b"],
  ],
] as const)(
  "an Errored %s catches content that throws once its step is selected, and the page goes on",
  async ([, View, left]) => {
    const [count, setCount] = createSignal(0);
    using page = shown(() => (
      <>
        <output data-testid="beside">{count()}</output>
        <View />
      </>
    ));
    await userEvent.click(page.host.querySelectorAll("button")[1]);
    await expect.poll(() => page.find("caught")?.textContent).toContain("broken content");
    await expect.poll(() => labels(page)).toEqual(left);
    setCount(1);
    flush();
    expect(page.get("beside").textContent).toBe("1");
    if (left.length === 0) return;
    await userEvent.click(page.host.querySelectorAll("button")[0]);
    await expect
      .poll(() => page.host.querySelector(".osechi-Stepper-content")?.textContent)
      .toBe("fine");
  },
);

test("an icon, a label and a description given as elements that change follow", async () => {
  const [ready, setReady] = createSignal(false);
  const word = (name: string) => (
    <Show when={ready()} fallback={`no ${name}`}>
      {name}
    </Show>
  );
  using page = shown(() => (
    <Stepper icon={word("sign")}>
      <Stepper.Step label={word("label")} description={word("more")} />
    </Stepper>
  ));
  expect(labels(page)).toEqual(["no signno labelno more"]);
  setReady(true);
  flush();
  expect(labels(page)).toEqual(["signlabelmore"]);
});

test("Tab goes from step to step past the ones that take no press, Enter and Space select, and the arrow keys do nothing", async () => {
  using page = shown(() => (
    <Stepper>
      <Stepper.Step label="a" />
      <Stepper.Step label="b" allowStepClick={false} />
      <Stepper.Step label="c" />
    </Stepper>
  ));
  const [first, , third] = page.host.querySelectorAll("button");
  first.focus();
  await userEvent.keyboard("{ArrowRight}");
  expect(document.activeElement).toBe(first);
  await userEvent.tab();
  expect(document.activeElement).toBe(third);
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => active(page)).toBe("3c");
  await userEvent.tab({ shift: true });
  expect(document.activeElement).toBe(first);
  await userEvent.keyboard(" ");
  await expect.poll(() => active(page)).toBe("1a");
});

test("a press held near the edge of a wide step selects it", async () => {
  using page = shown(() => (
    <Stepper>
      <Stepper.Step label="a" />
      <Stepper.Step label="b" miw={300} data-wide="" />
    </Stepper>
  ));
  await commands.holdNearTheEdge("[data-wide]");
  await commands.releasePress();
  await expect.poll(() => active(page)).toBe("2b");
});

function* mediaRulesIn(rules: CSSRuleList): Generator<CSSMediaRule> {
  for (const rule of rules) {
    if (rule instanceof CSSMediaRule) yield rule;
    if (rule instanceof CSSGroupingRule) yield* mediaRulesIn(rule.cssRules);
  }
}

function asOnATouchScreen(): Disposable {
  const query = "(pointer: coarse)";
  const rules = [...document.styleSheets]
    .flatMap((sheet) => [...mediaRulesIn(sheet.cssRules)])
    .filter(({ media }) => media.mediaText === query);
  expect(rules, query).not.toEqual([]);
  for (const { media } of rules) media.mediaText = "all";
  return {
    [Symbol.dispose]: () => {
      for (const { media } of rules) media.mediaText = query;
    },
  };
}

test.for(["xs", "sm", "md", "lg", "xl"] as const)(
  "on a touch screen a step of size %s takes presses 44 pixels high, and no step covers another, a content or a field after it, also where the steps wrap",
  (size) => {
    using page = shown(() => (
      <div style={{ position: "fixed", inset: "0 auto auto 0", width: "340px", padding: "20px" }}>
        <Stepper size={size}>
          <For each={["Account", "Address", "Payment", "Done"]}>
            {(name) => (
              <Stepper.Step label={name}>
                <input data-testid="field" style={{ display: "block" }} />
              </Stepper.Step>
            )}
          </For>
        </Stepper>
      </div>
    ));
    using _ = asOnATouchScreen();
    const steps = [...page.host.querySelectorAll("button")];
    const boxes = steps.map((step) => step.getBoundingClientRect());
    expect(new Set(boxes.map(({ top }) => top)).size, "lines").toBeGreaterThan(1);
    for (const [index, { left, right, top, bottom }] of boxes.entries()) {
      const middle = (left + right) / 2;
      const beyond = Math.max(0, (44 - (bottom - top)) / 2);
      for (const y of [top - beyond + 1, bottom + beyond - 1]) {
        expect(document.elementFromPoint(middle, y)?.closest("button"), `step ${index}`).toBe(
          steps[index],
        );
      }
      for (const [x, y] of [
        [left + 1, top + 1],
        [right - 1, bottom - 1],
      ]) {
        expect(document.elementFromPoint(x, y)?.closest("button"), `a corner of ${index}`).toBe(
          steps[index],
        );
      }
    }
    const field = page.get("field").getBoundingClientRect();
    expect(document.elementFromPoint(field.left + 5, field.top + 1)).toBe(page.get("field"));
  },
);
