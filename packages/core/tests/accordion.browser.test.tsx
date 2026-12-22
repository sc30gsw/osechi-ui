import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { holdBackStartedTransitions } from "#/tests/unstarted-transition.ts";

const { Accordion } = (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
await new Promise((loaded, failed) => {
  stylesheet.addEventListener("load", loaded);
  stylesheet.addEventListener("error", () => failed(new Error(`${stylesheet.href} did not load.`)));
  document.head.append(stylesheet);
});

const settles = () => new Promise((resolve) => setTimeout(resolve, 150));

function mounted(duration: number, controlled: boolean) {
  const [value, setValue] = createSignal<string | null>(null);
  const calls: string[] = [];
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <Accordion
        transitionDuration={duration}
        {...(controlled ? { value: value(), onChange: setValue } : {})}
      >
        <Accordion.Item value="shipping">
          <Accordion.Control>Shipping</Accordion.Control>
          <Accordion.Panel
            onTransitionStart={() => calls.push("start")}
            onTransitionEnd={() => calls.push("end")}
          >
            Shipping panel
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    ),
    host,
  );
  const control = () => host.querySelector<HTMLButtonElement>("button");
  return {
    calls,
    press: async (callsAfter: number) => {
      control()?.click();
      flush();
      await expect.poll(() => calls.length, { timeout: 5000 }).toBe(callsAfter);
      await settles();
    },
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

for (const [duration, moving] of [
  [0, "with no transition to run"],
  [50, "over a transition"],
] as const) {
  for (const controlled of [false, true]) {
    test(`${controlled ? "a controlled" : "an uncontrolled"} panel ${moving} reports the end of its opening and of its closing once each`, async () => {
      using accordion = mounted(duration, controlled);

      await accordion.press(2);
      expect(accordion.calls, "after the opening").toEqual(["start", "end"]);
      await accordion.press(4);
      expect(accordion.calls, "after the closing").toEqual(["start", "end", "start", "end"]);
    });
  }
}

test("a panel reports the end of its opening only once its transition has run, even when the engine has not yet started that transition when the behaviour asks", async () => {
  const opacities: string[] = [];
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <Accordion transitionDuration={50}>
        <Accordion.Item value="shipping">
          <Accordion.Control>Shipping</Accordion.Control>
          <Accordion.Panel
            onTransitionEnd={() => opacities.push(getComputedStyle(element).opacity)}
          >
            Shipping panel
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    ),
    host,
  );
  const element = host.querySelector<HTMLElement>('[role="region"]') as HTMLElement;
  holdBackStartedTransitions(element);

  host.querySelector<HTMLButtonElement>("button")?.click();
  flush();
  await expect.poll(() => opacities.length, { timeout: 5000 }).toBe(1);
  expect(opacities, "the panel's opacity when the end was reported").toEqual(["1"]);
  dispose();
  host.remove();
});

test("a panel taken away while its transition runs reports no end", async () => {
  const calls: string[] = [];
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <Accordion transitionDuration={200}>
        <Accordion.Item value="shipping">
          <Accordion.Control>Shipping</Accordion.Control>
          <Accordion.Panel onTransitionEnd={() => calls.push("end")}>
            Shipping panel
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    ),
    host,
  );
  holdBackStartedTransitions(host.querySelector<HTMLElement>('[role="region"]') as HTMLElement);
  host.querySelector<HTMLButtonElement>("button")?.click();
  flush();
  await new Promise((resolve) => setTimeout(resolve, 80));
  dispose();
  host.remove();
  await new Promise((resolve) => setTimeout(resolve, 400));
  expect(calls).toEqual([]);
});

for (const controlled of [false, true]) {
  test(`${controlled ? "a controlled" : "an uncontrolled"} panel whose content is mounted only while it is open grows to its content's height over its transition`, async () => {
    const [value, setValue] = createSignal<string | null>(null);
    const host = document.createElement("div");
    document.body.append(host);
    const dispose = render(
      () => (
        <Accordion
          keepMounted={false}
          transitionDuration={400}
          {...(controlled ? { value: value(), onChange: setValue } : {})}
        >
          <Accordion.Item value="shipping">
            <Accordion.Control>Shipping</Accordion.Control>
            <Accordion.Panel>
              <div style={{ height: "100px" }}>Shipping panel</div>
            </Accordion.Panel>
          </Accordion.Item>
        </Accordion>
      ),
      host,
    );
    try {
      const panel = host.querySelector<HTMLElement>('[role="region"]') as HTMLElement;
      expect(panel.childElementCount, "the closed panel's children").toBe(0);
      host.querySelector<HTMLButtonElement>("button")?.click();
      flush();
      await expect
        .poll(
          () => {
            const { height } = panel.getBoundingClientRect();
            return height > 0 && height < 100;
          },
          { interval: 10, timeout: 400, message: "a height on the way to the content's" },
        )
        .toBe(true);
      await expect
        .poll(() => panel.getBoundingClientRect().height, { timeout: 5000 })
        .toBeGreaterThanOrEqual(100);
    } finally {
      dispose();
      host.remove();
    }
  });
}
