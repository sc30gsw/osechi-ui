import { createRoot, createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import { type ContainerQueries, createQueryContainer, type Used } from "#/src/query-container.ts";

test("a container keeps its queries while the same widths are given again, and follows new widths and variables", () => {
  const [widths, setWidths] = createSignal<ContainerQueries["widths"]>([["a", "10px"]]);
  const [used, setUsed] = createSignal<readonly Used[]>([["p", 0]]);
  const { container, dispose } = createRoot((dispose) => {
    const container = createQueryContainer("a", () => ({ query: "container", widths: widths() }));
    container.report(used);
    return { container, dispose };
  });
  const queries = container.queries();

  setWidths([["a", "10.0px"]]);
  flush();
  expect(container.queries()).toBe(queries);

  setWidths([["a", "20px"]]);
  flush();
  expect(container.rules()).toContain("(min-width: 20px)");

  setUsed([["m", 0]]);
  flush();
  expect(container.rules()).toContain("--m:");
  dispose();
});
