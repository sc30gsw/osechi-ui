import { createSignal, flush, For, onCleanup, Show, untrack } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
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
