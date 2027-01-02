import { render } from "@solidjs/web";
import { flush, For } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { createVirtualRows } = (await import("#/dist/index.js")) as typeof Library;

const rowHeight = 40;
const keys = Array.from({ length: 500 }, (_, index) => `row ${index}`);

function listIn(scroller: HTMLElement, { withRefs }: { readonly withRefs: boolean }) {
  scroller.style.height = "200px";
  scroller.style.overflow = "auto";
  document.body.append(scroller);
  let rows: Library.VirtualRows | undefined;
  const dispose = render(() => {
    rows = createVirtualRows({ keys: () => keys, estimateHeight: rowHeight });
    return (
      <For each={rows.entries()}>
        {(entry) =>
          entry.kind === "space" ? (
            <div style={{ height: `${entry.height}px` }} />
          ) : (
            <div
              ref={withRefs ? entry.ref : undefined}
              data-key={entry.key}
              style={{ height: `${rowHeight}px` }}
            />
          )
        }
      </For>
    );
  }, scroller);
  rows?.scrollerRef(scroller);
  flush();
  onTestFinished(() => scroller.remove());
  return dispose;
}

test("a scroller anchors its scroll as it did before once the rows are gone", async () => {
  const scroller = document.createElement("div");
  scroller.style.setProperty("overflow-anchor", "auto");
  const dispose = listIn(scroller, { withRefs: true });
  await expect.poll(() => scroller.style.getPropertyValue("overflow-anchor")).toBe("none");
  dispose();
  flush();
  expect(scroller.style.getPropertyValue("overflow-anchor")).toBe("auto");
});

test("rows whose elements take no ref are drawn at their estimated height", async () => {
  const scroller = document.createElement("div");
  onTestFinished(listIn(scroller, { withRefs: false }));
  scroller.scrollTop = 100 * rowHeight;
  const first = () => scroller.querySelector('[data-key="row 100"]')?.getBoundingClientRect().top;
  await expect.poll(first).toBe(scroller.getBoundingClientRect().top);
});
