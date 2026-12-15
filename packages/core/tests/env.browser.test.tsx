import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterAll, afterEach, beforeAll, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { OsechiProvider, OptionalPortal, Transition, Collapse, createEnv } =
  (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("link");

beforeAll(async () => {
  stylesheet.rel = "stylesheet";
  stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
  const loaded = new Promise((resolve, reject) => {
    stylesheet.addEventListener("load", resolve);
    stylesheet.addEventListener("error", reject);
  });
  document.head.append(stylesheet);
  await loaded;
});

afterAll(() => stylesheet.remove());

const hosts: HTMLElement[] = [];

function mounted(view: () => unknown): HTMLElement {
  const host = document.createElement("div");
  document.body.append(host);
  hosts.push(host);
  render(view as () => never, host);
  flush();
  return host;
}

afterEach(() => {
  for (const host of hosts.splice(0)) host.remove();
});

test(
  "env test renders an OptionalPortal's children in place, and the default env moves them to the body",
  { tags: ["rule:provider-env-test"] },
  async () => {
    const inTest = mounted(() => (
      <OsechiProvider env="test">
        <OptionalPortal>in-place</OptionalPortal>
      </OsechiProvider>
    ));
    expect(inTest.textContent).toBe("in-place");

    const byDefault = mounted(() => (
      <OsechiProvider>
        <OptionalPortal>moved</OptionalPortal>
      </OsechiProvider>
    ));
    await expect.poll(() => document.querySelector("[data-portal]")?.textContent).toBe("moved");
    expect(byDefault.textContent).toBe("");
  },
);

function shownAfterMounting(env: "default" | "test"): HTMLElement | null {
  const [mountedChild, setMountedChild] = createSignal(false);
  const host = mounted(() => (
    <OsechiProvider env={env}>
      <Transition mounted={mountedChild()} duration={400}>
        {(style) => <p style={style()}>child</p>}
      </Transition>
    </OsechiProvider>
  ));
  setMountedChild(true);
  flush();
  return host.querySelector("p");
}

test(
  "env test shows a Transition's child as soon as it is mounted with no transition, and the default env waits for its frame",
  { tags: ["rule:provider-env-test"] },
  () => {
    const inTest = shownAfterMounting("test");
    expect(inTest?.textContent).toBe("child");
    expect(inTest?.style.transitionDuration ?? "").toBe("");

    expect(shownAfterMounting("default")).toBeNull();
  },
);

test(
  "env test gives a Collapse a transition of 0, and a provider inside another passes the outer env on unless it is given its own",
  { tags: ["rule:provider-env-test"] },
  () => {
    const host = mounted(() => (
      <OsechiProvider env="test">
        <Collapse expanded transitionDuration={400} data-case="test">
          content
        </Collapse>
        <OsechiProvider>
          <Collapse expanded transitionDuration={400} data-case="passed-on">
            content
          </Collapse>
        </OsechiProvider>
        <OsechiProvider env="default">
          <Collapse expanded transitionDuration={400} data-case="own">
            content
          </Collapse>
        </OsechiProvider>
      </OsechiProvider>
    ));
    const durationOf = (name: string) =>
      getComputedStyle(host.querySelector(`[data-case="${name}"]`) as Element).transitionDuration;

    expect(durationOf("test")).toBe("0s");
    expect(durationOf("passed-on")).toBe("0s");
    expect(durationOf("own")).toBe("0.4s");
  },
);

test(
  "createEnv gives default outside a provider, and the provider's env inside one",
  { tags: ["rule:provider-env-test"] },
  () => {
    const seen: string[] = [];
    function Probe() {
      seen.push(createEnv()());
      return null;
    }
    mounted(() => <Probe />);
    mounted(() => (
      <OsechiProvider env="test">
        <Probe />
      </OsechiProvider>
    ));

    expect(seen).toEqual(["default", "test"]);
  },
);
