import { createMemo, createSignal, Loading } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { page as screen, userEvent } from "vite-plus/test/browser";
import type { MenuProps } from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { library, logged, shown } from "#/tests/popover-pages.tsx";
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

const opened = {
  defaultOpened: true,
  transitionProps: { duration: 0 },
  withinPortal: false,
} as const;

function pageOf(children: () => MenuProps["children"], props: MenuProps = {}) {
  return shown(() => (
    <Menu {...opened} {...props}>
      <Menu.Target>
        <button type="button">View</button>
      </Menu.Target>
      <Menu.Dropdown>{children()}</Menu.Dropdown>
    </Menu>
  ));
}

const items = () => [
  ...document.querySelectorAll<HTMLElement>("[role=menuitemcheckbox], [role=menuitemradio]"),
];
const checkedNow = () =>
  items()
    .filter((item) => item.getAttribute("aria-checked") === "true")
    .map((item) => item.textContent);
const isOpen = () => document.querySelector("[role=menu]")?.matches(":popover-open") === true;
const press = async (name: string) => {
  await userEvent.click(screen.getByText(name, { exact: true }));
  await atRest();
};

test("a press on a checkbox item changes it and leaves the menu open with the focus where it was", async () => {
  const log = logged();
  using _ = pageOf(() => (
    <>
      <Menu.CheckboxItem defaultChecked onChange={(next) => log.said.push(`raster ${next}`)}>
        Raster
      </Menu.CheckboxItem>
      <Menu.CheckboxItem closeMenuOnClick>Rulers</Menu.CheckboxItem>
    </>
  ));
  await atRest();
  expect(checkedNow()).toEqual(["Raster"]);
  await press("Raster");
  expect(checkedNow()).toEqual([]);
  await press("Raster");
  expect(checkedNow()).toEqual(["Raster"]);
  expect(log.said).toEqual(["raster false", "raster true"]);
  expect(isOpen()).toBe(true);
  expect(document.activeElement).toBe(document.querySelector("[role=menu]"));
  await press("Rulers");
  expect(isOpen()).toBe(false);
});

test("Enter and Space press the focused item, and the arrow keys and letters go through both kinds", async () => {
  using _ = pageOf(() => (
    <>
      <Menu.CheckboxItem>Rulers</Menu.CheckboxItem>
      <Menu.CheckboxItem disabled>Lines</Menu.CheckboxItem>
      <Menu.RadioGroup defaultValue="s">
        <Menu.RadioItem value="s">Small</Menu.RadioItem>
        <Menu.RadioItem value="l">Large</Menu.RadioItem>
      </Menu.RadioGroup>
    </>
  ));
  await atRest();
  await userEvent.keyboard("{ArrowDown}{Enter}");
  await atRest();
  expect(checkedNow()).toEqual(["Rulers", "Small"]);
  await userEvent.keyboard("{ArrowDown}");
  expect(document.activeElement?.textContent).toBe("Small");
  await userEvent.keyboard("l");
  expect(document.activeElement?.textContent).toBe("Large");
  await userEvent.keyboard(" ");
  await atRest();
  expect(checkedNow()).toEqual(["Rulers", "Large"]);
  expect(isOpen()).toBe(true);
});

test("a checkbox group holds the values of its items, and adds a pressed one at the end", async () => {
  const log = logged();
  using _ = pageOf(() => (
    <Menu.CheckboxGroup
      defaultValue={["email"]}
      onChange={(values) => log.said.push(values.join())}
    >
      <Menu.CheckboxItem value="name">Name</Menu.CheckboxItem>
      <Menu.CheckboxItem value="email">Email</Menu.CheckboxItem>
      <Menu.CheckboxItem>Alone</Menu.CheckboxItem>
    </Menu.CheckboxGroup>
  ));
  await atRest();
  expect(checkedNow()).toEqual(["Email"]);
  await press("Name");
  await press("Email");
  await press("Alone");
  expect(checkedNow()).toEqual(["Name", "Alone"]);
  expect(log.said).toEqual(["email,name", "name"]);
});

test("two presses before the page updates both count in a group", async () => {
  const log = logged();
  using _ = pageOf(() => (
    <Menu.CheckboxGroup onChange={(values) => log.said.push(values.join())}>
      <Menu.CheckboxItem value="name">Name</Menu.CheckboxItem>
      <Menu.CheckboxItem value="email">Email</Menu.CheckboxItem>
    </Menu.CheckboxGroup>
  ));
  await atRest();
  for (const item of items()) item.click();
  await atRest();
  expect(checkedNow()).toEqual(["Name", "Email"]);
  expect(log.said).toEqual(["name", "name,email"]);
});

test("two presses before the page updates both count in a radio group, also back to the item checked at first", async () => {
  const log = logged();
  using _ = pageOf(() => (
    <Menu.RadioGroup defaultValue="s" onChange={(value) => log.said.push(value)}>
      <Menu.RadioItem value="s">Small</Menu.RadioItem>
      <Menu.RadioItem value="l">Large</Menu.RadioItem>
    </Menu.RadioGroup>
  ));
  await atRest();
  for (const item of items().reverse()) item.click();
  await atRest();
  expect(checkedNow()).toEqual(["Small"]);
  expect(log.said).toEqual(["l", "s"]);
});

test("an item's own checked and onChange come before its group", async () => {
  const log = logged();
  using _ = pageOf(() => (
    <>
      <Menu.CheckboxGroup defaultValue={["a"]} onChange={() => log.said.push("group")}>
        <Menu.CheckboxItem value="a" onChange={(next) => log.said.push(`a ${next}`)}>
          A
        </Menu.CheckboxItem>
        <Menu.CheckboxItem value="b" checked>
          B
        </Menu.CheckboxItem>
      </Menu.CheckboxGroup>
      <Menu.RadioGroup defaultValue="c" onChange={() => log.said.push("radios")}>
        <Menu.RadioItem value="c">C</Menu.RadioItem>
        <Menu.RadioItem value="d" onChange={(value) => log.said.push(`own ${value}`)}>
          D
        </Menu.RadioItem>
        <Menu.RadioItem value="e" checked onChange={(value) => log.said.push(`own ${value}`)}>
          E
        </Menu.RadioItem>
      </Menu.RadioGroup>
    </>
  ));
  await atRest();
  await press("A");
  await press("B");
  await press("D");
  await press("E");
  expect(checkedNow()).toEqual(["A", "B", "C", "E"]);
  expect(log.said).toEqual(["a false", "group", "own d"]);
});

test("a radio group checks one item, and a press on the checked one says nothing", async () => {
  const log = logged();
  const [value, setValue] = createSignal<string | null>("s");
  using _ = pageOf(() => (
    <Menu.RadioGroup
      value={value()}
      onChange={(next) => {
        log.said.push(next);
        setValue(next);
      }}
    >
      <Menu.RadioItem value="s">Small</Menu.RadioItem>
      <Menu.RadioItem value="l">Large</Menu.RadioItem>
    </Menu.RadioGroup>
  ));
  await atRest();
  await press("Small");
  expect(log.said).toEqual([]);
  await press("Large");
  expect(checkedNow()).toEqual(["Large"]);
  setValue(null);
  await atRest();
  expect(checkedNow()).toEqual([]);
  expect(log.said).toEqual(["l"]);
});

test("a press on an item that is off changes nothing", async () => {
  const log = logged();
  const said = () => void log.said.push("said");
  using _ = pageOf(() => (
    <>
      <Menu.CheckboxItem disabled onChange={said}>
        One
      </Menu.CheckboxItem>
      <Menu.CheckboxItem data-disabled onClick={said} onChange={said}>
        Two
      </Menu.CheckboxItem>
      <Menu.RadioItem value="three" aria-disabled="true" onChange={said}>
        Three
      </Menu.RadioItem>
    </>
  ));
  await atRest();
  for (const item of items()) item.click();
  await atRest();
  expect(checkedNow()).toEqual([]);
  expect(log.said).toEqual([]);
});

test("a first state that loads lands in the item and in both groups, and is asked for once", async () => {
  const log = logged();
  const answer = Promise.withResolvers<undefined>();
  const loads = <T,>(name: string, value: T) =>
    createMemo(async () => {
      log.said.push(name);
      await answer.promise;
      return value;
    });
  const Item = () => {
    const first = loads("item", true);
    return <Menu.CheckboxItem defaultChecked={first()}>Rulers</Menu.CheckboxItem>;
  };
  const Checks = () => {
    const first = loads("checks", ["b"]);
    return (
      <Menu.CheckboxGroup defaultValue={first()}>
        <Menu.CheckboxItem value="a">A</Menu.CheckboxItem>
        <Menu.CheckboxItem value="b">B</Menu.CheckboxItem>
      </Menu.CheckboxGroup>
    );
  };
  const Radios = () => {
    const first = loads("radios", "d");
    return (
      <Menu.RadioGroup defaultValue={first()}>
        <Menu.RadioItem value="c">C</Menu.RadioItem>
        <Menu.RadioItem value="d">D</Menu.RadioItem>
      </Menu.RadioGroup>
    );
  };
  using _ = pageOf(() => (
    <Loading fallback="Loading">
      <Item />
      <Checks />
      <Radios />
    </Loading>
  ));
  await atRest();
  answer.resolve(undefined);
  await expect.poll(checkedNow).toEqual(["Rulers", "B", "D"]);
  expect(log.said).toEqual(["item", "checks", "radios"]);
});

test("a mark of text is not read as part of the item's name", async () => {
  using _ = pageOf(() => (
    <Menu.CheckboxItem checked checkIcon="Yes">
      Rulers
    </Menu.CheckboxItem>
  ));
  await atRest();
  await expect
    .element(screen.getByRole("menuitemcheckbox", { name: "Rulers", exact: true }))
    .toBeInTheDocument();
});
