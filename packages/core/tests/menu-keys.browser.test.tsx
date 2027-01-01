import type { JSX } from "@solidjs/web";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import type { MenuDropdownProps } from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { library, shown } from "#/tests/popover-pages.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { Menu } = library;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  expect(gate.finishDescribed()).toEqual([]);
});

async function menuOf(items: () => JSX.Element, dropdown: Partial<MenuDropdownProps> = {}) {
  const page = shown(() => (
    <Menu transitionProps={{ duration: 0 }} defaultOpened>
      <Menu.Target>
        <button type="button">File</button>
      </Menu.Target>
      <Menu.Dropdown data-testid="dropdown" {...dropdown}>
        {items()}
      </Menu.Dropdown>
    </Menu>
  ));
  await atRest();
  return {
    focused: () => document.activeElement?.textContent,
    focus: (text: string) =>
      [...document.querySelectorAll<HTMLElement>("[role=menuitem]")]
        .find((item) => item.textContent === text)
        ?.focus(),
    press: (key: string, init: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
      document.activeElement?.dispatchEvent(event);
      return event.defaultPrevented;
    },
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

const saves = () => (
  <>
    <Menu.Item>Open</Menu.Item>
    <Menu.Item>Save</Menu.Item>
    <Menu.Item>Sample</Menu.Item>
    <Menu.Item>Save as</Menu.Item>
  </>
);

test("letters typed one after another search again from the first item, whatever has the focus", async () => {
  using menu = await menuOf(saves);
  menu.press("s");
  expect(menu.focused()).toBe("Save");
  menu.press("a");
  expect(menu.focused()).toBe("Save");
  menu.press("m");
  expect(menu.focused()).toBe("Sample");
});

test("a letter that finds an item is taken from the page, and one that finds none or comes with Control is not", async () => {
  using menu = await menuOf(saves);
  expect(menu.press("o")).toBe(true);
  expect(menu.press("s", { ctrlKey: true })).toBe(false);
  expect(menu.press("z")).toBe(false);
  expect(menu.focused()).toBe("Open");
});

test("Space after letters is left to the focused item", async () => {
  using menu = await menuOf(saves);
  for (const letter of "save") menu.press(letter);
  expect(menu.press(" ")).toBe(false);
  expect(menu.focused()).toBe("Save");
});

test("letters pass over an item with data-disabled, and read the label of an item without its sections", async () => {
  using menu = await menuOf(() => (
    <>
      <Menu.Item data-disabled>Copy</Menu.Item>
      <Menu.Item leftSection="*">{" Cut "}</Menu.Item>
    </>
  ));
  menu.press("c");
  expect(menu.focused()).toBe("* Cut ");
});

test("the keys stay out of a menu on the page inside the dropdown", async () => {
  using menu = await menuOf(() => (
    <>
      <Menu.Item>Open</Menu.Item>
      <Menu defaultOpened withinPortal={false} trapFocus={false}>
        <Menu.Target>
          <button type="button">More</button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item>Print</Menu.Item>
        </Menu.Dropdown>
      </Menu>
      <Menu.Item>Quit</Menu.Item>
    </>
  ));
  menu.focus("Open");
  menu.press("ArrowDown");
  expect(menu.focused()).toBe("Quit");
});

test("an arrow from the dropdown is taken from the page and goes to the first item that is not disabled", async () => {
  using menu = await menuOf(() => (
    <>
      <Menu.Item disabled>Open</Menu.Item>
      <Menu.Item>Save</Menu.Item>
    </>
  ));
  expect(menu.press("ArrowDown")).toBe(true);
  expect(menu.focused()).toBe("Save");
});

test("an arrow in a dropdown with no item moves nothing", async () => {
  using menu = await menuOf(() => <Menu.Label>Nothing here</Menu.Label>);
  menu.press("ArrowDown");
  expect(menu.focused()).toBe("Nothing here");
});

test("a key that the app's onKeyDown prevents moves nothing", async () => {
  using menu = await menuOf(saves, { onKeyDown: (event) => event.preventDefault() });
  menu.press("ArrowDown");
  menu.press("s");
  expect(document.activeElement?.getAttribute("role")).toBe("menu");
});

test("the app hears the pointer come to and leave the target of a Menu", async () => {
  const heard: string[] = [];
  using _ = shown(() => (
    <Menu>
      <Menu.Target
        onMouseEnter={() => heard.push("enter")}
        onMouseLeave={() => heard.push("leave")}
      >
        <button type="button">File</button>
      </Menu.Target>
      <Menu.Dropdown />
    </Menu>
  ));
  const target = document.querySelector("button");
  target?.dispatchEvent(new MouseEvent("mouseenter"));
  target?.dispatchEvent(new MouseEvent("mouseleave"));
  expect(heard).toEqual(["enter", "leave"]);
});

test("a second letter searches from the first item though the first letter stepped past it", async () => {
  using menu = await menuOf(() => (
    <>
      <Menu.Item>Copy</Menu.Item>
      <Menu.Item>Copy link</Menu.Item>
    </>
  ));
  menu.focus("Copy");
  menu.press("c");
  expect(menu.focused()).toBe("Copy link");
  menu.press("o");
  expect(menu.focused()).toBe("Copy");
});
