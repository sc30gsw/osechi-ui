import { createSignal, flush, For } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { library, shown } from "#/tests/popover-pages.tsx";

const { Accordion, createAccordion } = library;

function questionsOnPage<Multiple extends boolean = false>(
  options?: Library.AccordionOptions<Multiple>,
) {
  const [names, setNames] = createSignal(["tea", "rice", "soup"]);
  let controller!: Library.AccordionController<Multiple>;
  const Page = () => {
    controller = createAccordion<Multiple>(options) as typeof controller;
    return (
      <Accordion controller={controller as Library.AccordionController}>
        <For each={names()}>
          {(name) => (
            <Accordion.Item value={name}>
              <Accordion.Control disabled={name === "soup"}>{name}</Accordion.Control>
              <Accordion.Panel>About {name}</Accordion.Panel>
            </Accordion.Item>
          )}
        </For>
      </Accordion>
    );
  };
  const page = shown(() => <Page />);
  const open = () => {
    flush();
    return [...page.host.querySelectorAll("button[aria-expanded=true]")].map(
      (control) => control.textContent,
    );
  };
  return {
    controller,
    open,
    setNames,
    [Symbol.dispose]: () => page[Symbol.dispose](),
  };
}

test("toggle, expand and collapse of a controller open and close one item at a time", () => {
  using page = questionsOnPage();
  const { controller, open } = page;
  controller.toggle("tea");
  expect(open()).toEqual(["tea"]);
  expect([controller.isExpanded("tea"), controller.isExpanded("rice")]).toEqual([true, false]);
  controller.expand("rice");
  expect(controller.getValue(), "before the page has updated").toBe("rice");
  expect(controller.getExpandedItems()).toEqual(["rice"]);
  expect(open()).toEqual(["rice"]);
  controller.collapse("tea");
  expect(open()).toEqual(["rice"]);
  controller.toggle("rice");
  expect(open()).toEqual([]);
  expect(controller.value()).toBeNull();
});

test("with multiple, each command builds on the one before it, and expandAll opens the items on the page and keeps the others", () => {
  const onChange = vi.fn();
  using page = questionsOnPage({ multiple: true, onChange });
  const { controller, open, setNames } = page;
  controller.expand("rice");
  controller.toggle("tea");
  controller.collapse("rice");
  expect(onChange.mock.calls).toEqual([[["rice"]], [["rice", "tea"]], [["tea"]]]);
  expect(open()).toEqual(["tea"]);

  setNames(["rice", "soup"]);
  flush();
  expect(controller.getItems()).toEqual(["rice", "soup"]);
  controller.expandAll();
  expect(controller.getValue()).toEqual(["tea", "rice", "soup"]);
  expect(open()).toEqual(["rice", "soup"]);
  controller.collapseAll();
  expect(open()).toEqual([]);
});

test("expandAll does nothing when one item is open at most, and two items of one name count as one", () => {
  using page = questionsOnPage();
  const { controller, open, setNames } = page;
  controller.expandAll();
  expect(open()).toEqual([]);
  setNames(["tea", "rice", "tea"]);
  flush();
  expect(controller.getItems()).toEqual(["tea", "rice"]);
});

test("disableCollapse keeps the open item open for every command but setValue", () => {
  using page = questionsOnPage({ disableCollapse: true, defaultValue: "tea" });
  const { controller, open } = page;
  controller.collapse("tea");
  controller.toggle("tea");
  controller.collapseAll();
  expect(open()).toEqual(["tea"]);
  controller.toggle("rice");
  expect(open()).toEqual(["rice"]);
  controller.setValue(null);
  expect(open()).toEqual([]);
});

test("a controller with a value of the app asks it for each change and shows what it keeps", () => {
  const [kept, setKept] = createSignal<string | null>("tea");
  const onChange = vi.fn();
  using page = questionsOnPage({ value: kept, onChange });
  const { controller, open } = page;
  controller.expand("rice");
  expect(onChange.mock.calls).toEqual([["rice"]]);
  expect(open()).toEqual(["tea"]);
  setKept("soup");
  expect(open()).toEqual(["soup"]);
});
