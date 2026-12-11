import { render, type JSX } from "@solidjs/web";
import { createContext, useContext } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Headless from "#/src/headless.ts";

const headless = (await import("#/dist/headless.js")) as typeof Headless;

type Behaviour = Headless.Behaviour<typeof headless.tabs>;
const TabsContext = createContext<Behaviour>();
const parts = { root: {}, part: () => ({}) };
const useBehaviour = () => {
  const behaviour = useContext(TabsContext);
  if (!behaviour) throw new Error("missing tabs");
  return behaviour;
};

function Root(props: {
  orientation?: "horizontal" | "vertical";
  capture?: (api: Behaviour["api"]) => void;
  children: JSX.Element;
}) {
  const behaviour = headless.createBehaviour(headless.tabs, () => ({
    defaultValue: "one",
    orientation: props.orientation,
    onValueChange: () => undefined,
  }));
  props.capture?.(behaviour.api);
  const { root } = behaviour.bind(parts, { root: { slot: "root" } });
  return (
    <TabsContext value={behaviour}>
      <div {...root}>{props.children}</div>
    </TabsContext>
  );
}
function List(props: { children: JSX.Element }) {
  const { root } = useBehaviour().bind(parts, { root: { slot: "list" } });
  return <div {...root}>{props.children}</div>;
}
function Tab(props: { value: string; children: JSX.Element }) {
  const { root } = useBehaviour().bind(parts, {
    root: { slot: "tab", props: () => ({ value: props.value }) },
  });
  return <button {...root}>{props.children}</button>;
}
function Indicator() {
  const behaviour = useBehaviour();
  behaviour.use(headless.tabsIndicator);
  const { root } = behaviour.bind(parts, { root: { slot: "indicator" } });
  return <span {...root} data-probe-indicator />;
}
function mount(orientation?: "horizontal" | "vertical") {
  const host = document.createElement("div");
  document.body.append(host);
  let api: Behaviour["api"] | undefined;
  const dispose = render(
    () => (
      <Root orientation={orientation} capture={(given) => (api = given)}>
        <List>
          <Tab value="one">One</Tab>
          <Tab value="two">Two</Tab>
          <Tab value="three">Three</Tab>
          <Indicator />
        </List>
      </Root>
    ),
    host,
  );
  return {
    host,
    direction: () =>
      host.querySelector("[data-probe-indicator]")?.getAttribute("data-activation-direction"),
    select(value: string) {
      return api?.setValue(value);
    },
    indicator: () => host.querySelector<HTMLElement>("[data-probe-indicator]"),
    close: () => {
      dispose();
      host.remove();
    },
  };
}

test("selection writes activation direction through tabs parts and indicator slot", async () => {
  const probe = mount();
  try {
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(probe.direction()).toBe("none");
    expect(probe.select("two")).toBe(true);
    expect(probe.direction()).toBe("right");
    await Promise.resolve();
    expect(
      probe.host.querySelector('[role="tablist"]')?.getAttribute("data-activation-direction"),
    ).toBe("right");
    probe.select("one");
    expect(probe.direction()).toBe("left");
    const style = probe.indicator()?.style;
    expect(Number.parseFloat(style?.getPropertyValue("--active-tab-width") ?? "")).toBeGreaterThan(
      0,
    );
    expect(style?.getPropertyValue("--active-tab-left")).toMatch(/px$/);
  } finally {
    probe.close();
  }
});

test("vertical selection writes down and up activation directions", () => {
  const probe = mount("vertical");
  try {
    const list = probe.host.querySelector<HTMLElement>('[role="tablist"]');
    if (list) {
      list.style.display = "flex";
      list.style.flexDirection = "column";
    }
    probe.select("two");
    expect(probe.direction()).toBe("down");
    probe.select("one");
    expect(probe.direction()).toBe("up");
  } finally {
    probe.close();
  }
});
