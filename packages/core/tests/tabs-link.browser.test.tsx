import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { beforeAll, beforeEach, expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

beforeAll(linkLibraryStylesheets);

beforeEach(() => {
  history.replaceState(null, "", location.pathname + location.search);
});

type Heard = Pick<Library.TabsChangeDetails, "reason" | "source"> & { value: string | null };

function linkTabs(
  props: Partial<Library.TabsProps> = {},
  second: Partial<Library.TabsTabProps<"a">> = {},
  first: Partial<Library.TabsTabProps<"a">> = {},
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
          <library.Tabs.Tab value="one" component="a" href="#one" {...first}>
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

test("a link tab looks like a button tab, at rest, selected and disabled", () => {
  const look = (tab: HTMLElement) => {
    const { color, cursor, fontSize, height, opacity, textDecorationLine } = getComputedStyle(tab);
    return { color, cursor, fontSize, height, opacity, textDecorationLine };
  };
  for (const disabled of [false, true]) {
    const links = linkTabs({}, { disabled });
    const buttons = linkTabs({}, { disabled, component: "button" } as object);
    expect(buttons.two.tagName).toBe("BUTTON");
    expect(look(links.two)).toEqual(look(buttons.two));
    expect(look(links.two).textDecorationLine).toBe("none");
  }
  expect(look(linkTabs().one).textDecorationLine).toBe("none");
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

test("a click on a disabled link tab that is selected leaves it selected, and calls no onClick", () => {
  let clicks = 0;
  const { heard, one, selected } = linkTabs(
    { allowTabDeactivation: true },
    {},
    { disabled: true, onClick: () => (clicks += 1) },
  );
  expect(pressed(one, {})).toBe(false);
  expect(selected()).toBe("One");
  expect(heard).toEqual([]);
  expect(clicks).toBe(0);
});

for (const [how, activateTabWithKeyboard, keys] of [
  ["an arrow key", true, "{ArrowRight}"],
  ["Space", false, "{ArrowRight} "],
] as const) {
  test(`${how} that follows a link to a place in its panel shows the panel first, scrolls to the place and keeps the focus on the tab`, async () => {
    const host = document.createElement("div");
    document.body.append(host);
    const dispose = render(
      () => (
        <library.Tabs defaultValue="one" activateTabWithKeyboard={activateTabWithKeyboard}>
          <library.Tabs.List aria-label="Places">
            <library.Tabs.Tab value="one" component="a" href="#one">
              One
            </library.Tabs.Tab>
            <library.Tabs.Tab value="two" component="a" href="#place">
              Two
            </library.Tabs.Tab>
            <library.Tabs.Tab value="three" component="a" href="#three">
              Three
            </library.Tabs.Tab>
          </library.Tabs.List>
          <library.Tabs.Panel value="one">One panel</library.Tabs.Panel>
          <library.Tabs.Panel value="two">
            <div style={{ height: "300vh" }} />
            <p id="place">Place</p>
            <div style={{ height: "300vh" }} />
          </library.Tabs.Panel>
          <library.Tabs.Panel value="three">Three panel</library.Tabs.Panel>
        </library.Tabs>
      ),
      host,
    );
    onTestFinished(() => {
      dispose();
      host.remove();
      window.scrollTo(0, 0);
    });
    const tabs = [...host.querySelectorAll<HTMLElement>('[role="tab"]')];
    tabs[0]?.focus();
    await userEvent.keyboard(keys);
    await expect.poll(() => location.hash).toBe("#place");
    await expect.poll(() => window.scrollY).toBeGreaterThan(window.innerHeight);
    expect(document.activeElement).toBe(tabs[1]);
    await userEvent.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(tabs[2]);
  });
}

test("a key that leaves the focus on a link that is not selected selects it and follows it", async () => {
  const { one, selected } = linkTabs({ defaultValue: null, loop: false });
  one.focus();
  await userEvent.keyboard("{ArrowLeft}");
  expect([selected(), location.hash]).toEqual(["One", "#one"]);
});

test("an arrow key moves the focus to a link to another window and opens nothing", async () => {
  let clicks = 0;
  const { heard, one, two } = linkTabs({}, { target: "_blank", onClick: () => (clicks += 1) });
  one.focus();
  await userEvent.keyboard("{ArrowRight}");
  expect(document.activeElement).toBe(two);
  expect([clicks, heard]).toEqual([0, []]);
});
