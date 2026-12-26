import { createMemo, createSignal, flush, Loading } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { mounted, reader } from "#/tests/direction-pages.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { DirectionProvider, ScrollArea } = (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
await new Promise((loaded, failed) => {
  stylesheet.addEventListener("load", loaded);
  stylesheet.addEventListener("error", failed);
  document.head.append(stylesheet);
});

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
  document.documentElement.removeAttribute("dir");
});

const content = () => <div style={{ width: "500px", height: "500px" }} />;

function viewportIn(host: HTMLElement): HTMLElement {
  const viewport = host.querySelector<HTMLElement>("[data-scrollarea-viewport]");
  if (viewport === null) throw new Error("The area has no viewport.");
  return viewport;
}

test(
  "a change of direction reports no edge, and the scrolls after it report the edges they arrive at",
  { tags: ["rule:restated-model-scroll-area-tied"] },
  async () => {
    const told: string[] = [];
    const { Reader, controls } = reader();
    using page = mounted(() => (
      <DirectionProvider>
        <Reader />
        <ScrollArea
          h={100}
          w={200}
          onScrollPositionChange={({ x, y }) => told.push(`${x} ${y}`)}
          onLeftReached={() => told.push("left")}
          onRightReached={() => told.push("right")}
        >
          {content()}
        </ScrollArea>
      </DirectionProvider>
    ));
    const viewport = viewportIn(page.host);
    const tells = async (to: ScrollToOptions, expected: readonly string[]) => {
      told.length = 0;
      viewport.scrollTo({ behavior: "instant", ...to });
      await vi.waitFor(() => expect(told, JSON.stringify(to)).toEqual(expected));
    };
    await tells({ top: 10 }, ["0 10"]);
    controls().setDirection("rtl");
    flush();
    await tells({ top: 20 }, ["0 20"]);
    await tells({ left: -300 }, ["-300 20", "left"]);
    await tells({ left: 0 }, ["0 20", "right"]);
    controls().setDirection("ltr");
    flush();
    await tells({ top: 30 }, ["0 30"]);
    await tells({ left: 300 }, ["300 30", "right"]);
  },
);

test.for([
  { from: "ltr", to: "rtl", left: -300, edge: "left" },
  { from: "rtl", to: "ltr", left: 300, edge: "right" },
] as const)(
  "one scroll to the far edge reports it after an ancestor turns the text from $from to $to",
  { tags: ["rule:restated-model-scroll-area-tied"] },
  async ({ from, to, left, edge }) => {
    const told: string[] = [];
    const [turned, setTurned] = createSignal(false);
    using page = mounted(() => (
      <div dir={turned() ? to : from}>
        <ScrollArea
          h={100}
          w={200}
          type="always"
          onScrollPositionChange={({ x, y }) => told.push(`${x} ${y}`)}
          onLeftReached={() => told.push("left")}
          onRightReached={() => told.push("right")}
        >
          {content()}
        </ScrollArea>
      </div>
    ));
    const viewport = viewportIn(page.host);
    viewport.scrollTo({ behavior: "instant", top: 10 });
    await vi.waitFor(() => expect(told).toEqual(["0 10"]));
    setTurned(true);
    flush();
    told.length = 0;
    viewport.scrollTo({ behavior: "instant", left });
    await vi.waitFor(() => expect(told).toEqual([`${left} 10`, edge]));
  },
);

test("scrollbars that is still loading waits for its value and draws the scrollbars it names", async () => {
  const { promise, resolve } = Promise.withResolvers<"y">();
  const Area = () => {
    const loaded = createMemo(() => promise);
    return (
      <ScrollArea h={100} w={200} type="always" scrollbars={loaded()}>
        {content()}
      </ScrollArea>
    );
  };
  using page = mounted(() => (
    <Loading fallback="loading">
      <Area />
    </Loading>
  ));
  resolve("y");
  await vi.waitFor(() => expect(getComputedStyle(viewportIn(page.host)).overflowX).toBe("hidden"));
});

test("startScrollPosition that is still loading scrolls the area once when it lands, and no later value scrolls it again", async () => {
  const { promise, resolve } = Promise.withResolvers<number>();
  const [added, setAdded] = createSignal(0);
  const Area = () => {
    const loaded = createMemo(() => promise);
    return (
      <ScrollArea h={100} w={200} startScrollPosition={{ y: loaded() + added() }}>
        {content()}
      </ScrollArea>
    );
  };
  using page = mounted(() => (
    <Loading fallback="loading">
      <Area />
    </Loading>
  ));
  resolve(60);
  await vi.waitFor(() => expect(viewportIn(page.host).scrollTop).toBe(60));
  setAdded(20);
  flush();
  expect(viewportIn(page.host).scrollTop, "a later value").toBe(60);
});
