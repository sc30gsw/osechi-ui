import { createComponent, render } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

function mount(props: Partial<Library.TabsProps>) {
  const host = document.createElement("div");
  document.body.append(host);
  host.addEventListener("keydown", (event) => event.preventDefault());
  host.addEventListener("click", (event) => event.preventDefault());
  const given = props as Library.TabsProps;
  Object.defineProperty(given, "children", {
    enumerable: true,
    get() {
      return [
        createComponent(library.Tabs.List, {
          "aria-label": "prevented",
          get children() {
            return [
              createComponent(library.Tabs.Tab, { value: "a", children: "A" }),
              createComponent(library.Tabs.Tab, { value: "b", disabled: true, children: "B" }),
              createComponent(library.Tabs.Tab, { value: "c", children: "C" }),
            ];
          },
        }),
      ];
    },
  });
  const dispose = render(() => createComponent(library.Tabs, given), host);
  return {
    tab: (name: string) =>
      [...host.querySelectorAll<HTMLElement>('[role="tab"]')].find(
        (element) => element.textContent === name,
      ) as HTMLElement,
    selected: () => host.querySelector('[role="tab"][aria-selected="true"]')?.textContent ?? null,
    close: () => {
      dispose();
      host.remove();
    },
  };
}

test(
  "a key whose default an ancestor already prevented moves neither the focus nor the selection of a Tabs, even where the next tab is disabled",
  { tags: ["rule:part-bound-behaviour-slot"] },
  () => {
    const tabs = mount({ defaultValue: "a" });
    try {
      tabs.tab("A").focus();
      tabs
        .tab("A")
        .dispatchEvent(
          new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }),
        );

      expect(document.activeElement).toBe(tabs.tab("A"));
      expect(tabs.selected()).toBe("A");
    } finally {
      tabs.close();
    }
  },
);

test(
  "a click whose default an ancestor already prevented leaves the selected tab of a Tabs that allows deactivation selected",
  { tags: ["rule:part-bound-behaviour-slot"] },
  async () => {
    const tabs = mount({ defaultValue: "a", allowTabDeactivation: true });
    try {
      tabs.tab("A").click();
      await new Promise((settled) => requestAnimationFrame(settled));

      expect(tabs.selected()).toBe("A");
    } finally {
      tabs.close();
    }
  },
);
