import { createComponent, render } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

function tabs(props: Partial<Library.TabsProps>) {
  const given = props as Library.TabsProps;
  Object.defineProperty(given, "children", {
    enumerable: true,
    get() {
      return [
        createComponent(library.Tabs.List, {
          "aria-label": "indicated",
          get children() {
            return [
              createComponent(library.Tabs.Tab, { value: "one", children: "One" }),
              createComponent(library.Tabs.Tab, { value: "two", children: "Two" }),
              createComponent(library.Tabs.Tab, { value: "three", children: "Three" }),
              createComponent(library.Tabs.Indicator, { "data-probe": "" }),
            ];
          },
        }),
        createComponent(library.Tabs.Panel, { value: "one", children: "One panel" }),
        createComponent(library.Tabs.Panel, { value: "two", children: "Two panel" }),
        createComponent(library.Tabs.Panel, { value: "three", children: "Three panel" }),
      ];
    },
  });
  return createComponent(library.Tabs, given);
}

async function mount(props: Partial<Library.TabsProps>) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(() => tabs(props), host);
  await new Promise((resolve) => setTimeout(resolve, 0));
  const tab = (name: string) =>
    [...host.querySelectorAll<HTMLElement>('[role="tab"]')].find(
      (element) => element.textContent === name,
    ) as HTMLElement;
  const indicator = host.querySelector<HTMLElement>("[data-probe]") as HTMLElement;
  return {
    host,
    tab,
    indicator,
    list: host.querySelector<HTMLElement>('[role="tablist"]') as HTMLElement,
    close: () => {
      dispose();
      host.remove();
    },
  };
}

async function settled() {
  await new Promise((resolve) => setTimeout(resolve, 400));
}

test("the indicator is a presentational span of the list that is visible once it has measured the selected tab", async () => {
  const probe = await mount({ defaultValue: "one" });
  try {
    expect(probe.indicator.tagName).toBe("SPAN");
    expect(probe.indicator.getAttribute("role")).toBe("presentation");
    expect(probe.list.contains(probe.indicator)).toBe(true);
    expect(probe.indicator.hasAttribute("data-visible")).toBe(true);
    expect(probe.indicator.getAttribute("data-orientation")).toBe("horizontal");
    expect(probe.indicator.getAttribute("data-activation-direction")).toBe("none");
  } finally {
    probe.close();
  }
});

test("the indicator measures the selected tab from the list's corner, follows the selection and reports which way it moved", async () => {
  const probe = await mount({ defaultValue: "one" });
  try {
    const measured = (name: string) => {
      const list = probe.list.getBoundingClientRect();
      const tab = probe.tab(name).getBoundingClientRect();
      const variable = (property: string) =>
        Number.parseFloat(probe.indicator.style.getPropertyValue(`--active-tab-${property}`));
      return [
        variable("left") - (tab.left - list.left),
        variable("top") - (tab.top - list.top),
        variable("width") - tab.width,
        variable("height") - tab.height,
      ].map((distance) => Math.abs(Math.round(distance)));
    };
    expect(measured("One")).toEqual([0, 0, 0, 0]);
    await userEvent.click(probe.tab("Three"));
    await settled();
    expect(measured("Three")).toEqual([0, 0, 0, 0]);
    expect(probe.indicator.getAttribute("data-activation-direction")).toBe("right");
    await userEvent.click(probe.tab("Two"));
    expect(probe.indicator.getAttribute("data-activation-direction")).toBe("left");
  } finally {
    probe.close();
  }
});

test("in a vertical list the indicator reports down and up", async () => {
  const probe = await mount({ defaultValue: "one", orientation: "vertical" });
  try {
    probe.list.style.display = "flex";
    probe.list.style.flexDirection = "column";
    await userEvent.click(probe.tab("Two"));
    expect(probe.indicator.getAttribute("data-orientation")).toBe("vertical");
    expect(probe.indicator.getAttribute("data-activation-direction")).toBe("down");
    await userEvent.click(probe.tab("One"));
    expect(probe.indicator.getAttribute("data-activation-direction")).toBe("up");
  } finally {
    probe.close();
  }
});

test("a Tabs with no selected tab shows no indicator", async () => {
  const probe = await mount({ defaultValue: null });
  try {
    expect(probe.indicator.hasAttribute("data-visible")).toBe(false);
  } finally {
    probe.close();
  }
});

test("the indicator takes the consumer's class, style and attributes like every part", async () => {
  const probe = await mount({ defaultValue: "one" });
  try {
    expect(probe.indicator.hasAttribute("data-probe")).toBe(true);
  } finally {
    probe.close();
  }
});
