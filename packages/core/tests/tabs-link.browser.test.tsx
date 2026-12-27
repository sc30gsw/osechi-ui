import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { beforeEach, expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

beforeEach(() => {
  history.replaceState(null, "", location.pathname + location.search);
});

type Heard = Pick<Library.TabsChangeDetails, "reason" | "source"> & { value: string | null };

function linkTabs(
  props: Partial<Library.TabsProps> = {},
  second: Partial<Library.TabsTabProps<"a">> = {},
) {
  const heard: Heard[] = [];
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <library.Tabs
        defaultValue="one"
        onChange={(value, { reason, source }) => heard.push({ value, reason, source })}
        {...props}
      >
        <library.Tabs.List aria-label="Pages">
          <library.Tabs.Tab value="one" component="a" href="#one">
            One
          </library.Tabs.Tab>
          <library.Tabs.Tab value="two" component="a" href="#two" {...second}>
            Two
          </library.Tabs.Tab>
        </library.Tabs.List>
      </library.Tabs>
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
    history.replaceState(null, "", location.pathname + location.search);
  });
  const [one, two] = host.querySelectorAll<HTMLElement>('[role="tab"]') as unknown as [
    HTMLElement,
    HTMLElement,
  ];
  const selected = () => host.querySelector('[aria-selected="true"]')?.textContent;
  return { heard, one, two, selected };
}

const pressed = (tab: HTMLElement, how: MouseEventInit) => {
  let followed = false;
  const stop = (event: Event) => {
    followed = !event.defaultPrevented;
    event.preventDefault();
  };
  window.addEventListener("click", stop, { once: true });
  tab.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...how }));
  flush();
  return followed;
};

test("a tab that is a link is a tab with an address and no button type", () => {
  const { one, two } = linkTabs();
  expect([one.tagName, one.getAttribute("href"), one.hasAttribute("type")]).toEqual([
    "A",
    "#one",
    false,
  ]);
  expect([one.tabIndex, two.tabIndex]).toEqual([0, -1]);
});

test("a press on a link tab selects it and follows the link", async () => {
  const { heard, two, selected } = linkTabs();
  await userEvent.click(two);
  expect(selected()).toBe("Two");
  expect(location.hash).toBe("#two");
  expect(heard).toEqual([{ value: "two", reason: "item-press", source: "mouse" }]);
});

test("an arrow key that selects a link tab follows the link, and still says that a key moved", async () => {
  const { heard, one, two, selected } = linkTabs();
  one.focus();
  await userEvent.keyboard("{ArrowRight}");
  expect(document.activeElement).toBe(two);
  expect(selected()).toBe("Two");
  expect(location.hash).toBe("#two");
  expect(heard).toEqual([{ value: "two", reason: "list-navigation", source: "keyboard" }]);
});

test("without activation by the keyboard, an arrow key follows no link and Space does", async () => {
  const { one, selected } = linkTabs({ activateTabWithKeyboard: false });
  one.focus();
  await userEvent.keyboard("{ArrowRight}");
  expect([selected(), location.hash]).toEqual(["One", ""]);
  await userEvent.keyboard(" ");
  expect([selected(), location.hash]).toEqual(["Two", "#two"]);
});

test("an arrow key that reaches the selected link does not deselect it", async () => {
  const { heard, one, selected } = linkTabs({ defaultValue: "two", allowTabDeactivation: true });
  one.focus();
  await userEvent.keyboard("{ArrowRight}");
  expect(selected()).toBe("Two");
  expect(heard).toEqual([]);
});

for (const [how, second, init] of [
  ["a press with Control", {}, { ctrlKey: true }],
  ["a press on a link to another window", { target: "_blank" }, {}],
] as const) {
  test(`${how} opens the page elsewhere and leaves the selection`, () => {
    const { heard, two, selected } = linkTabs(
      { defaultValue: "two", allowTabDeactivation: true },
      second,
    );
    expect(pressed(two, init)).toBe(true);
    expect(selected()).toBe("Two");
    expect(heard).toEqual([]);
  });
}

test("a disabled link tab says so, follows no link and is not selected", () => {
  const { heard, two, selected } = linkTabs({}, { disabled: true });
  expect([two.getAttribute("aria-disabled"), two.hasAttribute("disabled")]).toEqual([
    "true",
    false,
  ]);
  expect(pressed(two, {})).toBe(false);
  expect(selected()).toBe("One");
  expect(heard).toEqual([]);
});

test("renderRoot draws the tab with the element it returns", async () => {
  const { two, selected } = linkTabs(
    {},
    { renderRoot: (props) => <a {...props} href="#drawn" data-drawn="" /> },
  );
  expect(two.hasAttribute("data-drawn")).toBe(true);
  await userEvent.click(two);
  expect([selected(), location.hash]).toEqual(["Two", "#drawn"]);
});
