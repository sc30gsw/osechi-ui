import { createSignal, flush, Show } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { PopoverProps } from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { library, listeners, logged, shown } from "#/tests/popover-pages.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { createAgent } = await import("#/dist/headless.js");
const { Combobox, Menu, Popover } = library;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  expect(gate.finishDescribed()).toEqual([]);
});

const besideEachOther = { position: "absolute", top: "200px", width: "80px" } as const;

function Member(props: PopoverProps & { name: string; left?: number; onPress?: () => void }) {
  return (
    <Popover
      closeOnClickOutside={false}
      transitionProps={{ duration: 0 }}
      {...props}
      id={`${props.name}-id`}
    >
      <Popover.Target>
        <button
          data-testid={props.name}
          onClick={() => props.onPress?.()}
          style={{ ...besideEachOther, left: `${props.left ?? 60}px` }}
          type="button"
        >
          {props.name}
        </button>
      </Popover.Target>
      <Popover.Dropdown data-testid={`${props.name}-dropdown`}>
        <input aria-label={props.name} data-testid={`${props.name}-field`} />
        {props.children}
      </Popover.Dropdown>
    </Popover>
  );
}

function pageOf(view: () => unknown) {
  const page = shown(view);
  const names = () =>
    [...document.querySelectorAll<HTMLElement>("[data-testid$='-dropdown']")]
      .filter((dropdown) => dropdown.matches(":popover-open"))
      .map((dropdown) => dropdown.dataset.testid?.replace("-dropdown", ""));
  return {
    ...page,
    press: (name: string) => userEvent.click(page.get(name)),
    showsOnly: async (...wanted: string[]) => {
      await expect.poll(names).toEqual(wanted);
      await atRest();
      expect(names()).toEqual(wanted);
    },
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

test("opening a member closes the one that was open, which hears a close and no dismissal", async () => {
  const log = logged();
  using page = pageOf(() => (
    <Popover.Group>
      <Member name="bold" {...listeners(log)} />
      <div>
        <Member name="italic" left={220} />
      </div>
    </Popover.Group>
  ));
  await page.press("bold");
  await page.showsOnly("bold");
  await page.press("italic");
  await page.showsOnly("italic");
  expect(log.said).toEqual(["change:true", "open", "change:false", "close"]);
  await page.press("bold");
  await page.showsOnly("bold");
});

test.for([true, false])(
  "a controlled member is asked to close, and its app that grants it: %s decides",
  async (grants) => {
    const log = logged();
    const [opened, setOpened] = createSignal(false);
    using page = pageOf(() => (
      <Popover.Group>
        <Member
          name="bold"
          {...listeners(log)}
          opened={opened()}
          onChange={(next) => {
            log.said.push(`change:${next}`);
            if (grants) setOpened(next);
          }}
          onPress={() => setOpened(true)}
        />
        <Member name="italic" left={220} />
        <Member name="underline" left={380} />
      </Popover.Group>
    ));
    await page.press("bold");
    await page.showsOnly("bold");
    await page.press("italic");
    await page.showsOnly(...(grants ? ["italic"] : ["bold", "italic"]));
    expect(log.said).toEqual(["open", "change:false", ...(grants ? ["close"] : [])]);
    await page.press("underline");
    await page.showsOnly(...(grants ? ["underline"] : ["bold", "underline"]));
    expect(log.said, "it is asked once").toHaveLength(grants ? 3 : 2);
  },
);

test("a controlled member closes the others as its app opens it, in a press and on hover", async () => {
  const [pressed, setPressed] = createSignal(false);
  const [hovered, setHovered] = createSignal(false);
  using page = pageOf(() => (
    <Popover.Group>
      <Member name="bold" />
      <Member
        name="italic"
        left={220}
        opened={pressed()}
        onChange={(next) => setPressed(next)}
        onPress={() => setPressed(true)}
      />
      <Member
        name="underline"
        left={380}
        opened={hovered()}
        onChange={(next) => setHovered(next)}
      />
    </Popover.Group>
  ));
  await page.press("bold");
  await page.showsOnly("bold");
  await page.press("italic");
  await page.showsOnly("italic");
  page.get("underline").addEventListener("mouseenter", () => setHovered(true));
  await userEvent.hover(page.get("underline"));
  await page.showsOnly("underline");
});

test("a member that an agent opens closes the one that was open", async () => {
  using page = pageOf(() => (
    <Popover.Group>
      <Member name="bold" />
      <Member name="italic" left={220} />
    </Popover.Group>
  ));
  await page.press("bold");
  const agent = await createAgent();
  const closed = agent
    .snapshot()
    .find(({ component, open }) => component === "popover" && open !== true);
  if (closed === undefined) throw new Error("the agent's snapshot has no closed popover.");
  await agent.act({ steps: [{ ref: closed.ref, action: "open" }] });
  await page.showsOnly("italic");
});

const focusIsOn = (page: { get: (name: string) => HTMLElement }, name: string) =>
  expect.poll(() => document.activeElement).toBe(page.get(name));

test("a member that its group closed takes no focus back, and takes it back after its next opening", async () => {
  const [hovered, setHovered] = createSignal(false);
  using page = pageOf(() => (
    <Popover.Group>
      <Member name="bold" returnFocus trapFocus />
      <Member name="italic" left={220} opened={hovered()} />
    </Popover.Group>
  ));
  const opensFromItsTarget = async () => {
    page.get("bold").focus();
    await userEvent.keyboard("{Enter}");
    await focusIsOn(page, "bold-field");
  };
  await opensFromItsTarget();
  setHovered(true);
  flush();
  await page.showsOnly("italic");
  expect(document.activeElement, "after the group closed it").not.toBe(page.get("bold"));
  setHovered(false);
  flush();
  await opensFromItsTarget();
  await page.showsOnly("bold");
  page.get("bold").click();
  await page.showsOnly();
  await focusIsOn(page, "bold");
});

test("a member whose app refused to close for its group takes the focus back when the app closes it later", async () => {
  const [open, setOpen] = createSignal(false);
  const [other, setOther] = createSignal(false);
  using page = pageOf(() => (
    <Popover.Group>
      <Member name="bold" returnFocus opened={open()} />
      <Member name="italic" left={220} opened={other()} />
    </Popover.Group>
  ));
  page.get("bold").focus();
  setOpen(true);
  flush();
  page.get("bold-field").focus();
  setOther(true);
  flush();
  await page.showsOnly("bold", "italic");
  setOpen(false);
  flush();
  await page.showsOnly("italic");
  await focusIsOn(page, "bold");
});

test("a member that its app closes as another opens takes the focus back, whichever is written first", async () => {
  const [open, setOpen] = createSignal<string>();
  using page = pageOf(() => (
    <Popover.Group>
      <Member name="bold" returnFocus opened={open() === "bold"} />
      <Member name="italic" left={220} returnFocus opened={open() === "italic"} />
    </Popover.Group>
  ));
  for (const [first, second] of [
    ["bold", "italic"],
    ["italic", "bold"],
  ] as const) {
    page.get(first).focus();
    setOpen(first);
    flush();
    page.get(`${first}-field`).focus();
    setOpen(second);
    flush();
    await page.showsOnly(second);
    await focusIsOn(page, first);
    setOpen(undefined);
    flush();
    await page.showsOnly();
  }
});

test("a Popover inside a member, another group and a group inside a member are apart from the group", async () => {
  using page = pageOf(() => (
    <>
      <Popover.Group>
        <Member name="outer">
          <Member name="inner" left={0} />
          <Popover.Group>
            <Member name="first" left={100} />
            <Member name="second" left={200} />
          </Popover.Group>
        </Member>
      </Popover.Group>
      <Popover.Group>
        <Member name="other" left={600} />
      </Popover.Group>
    </>
  ));
  const opens = (name: string) => {
    page.get(name).click();
    flush();
  };
  opens("outer");
  opens("inner");
  opens("first");
  opens("other");
  await expect.poll(() => page.find("first-dropdown")?.matches(":popover-open")).toBe(true);
  opens("second");
  await expect.poll(() => page.find("first-dropdown")).toBeNull();
  for (const name of ["outer", "inner", "second", "other"]) {
    expect(page.get(`${name}-dropdown`).matches(":popover-open"), name).toBe(true);
  }
});

test("a disabled member leaves the group, and closes the open one as it is enabled again", async () => {
  const log = logged();
  const [disabled, setDisabled] = createSignal(false);
  using page = pageOf(() => (
    <Popover.Group>
      <Member name="bold" {...listeners(log)} defaultOpened disabled={disabled()} />
      <Member name="italic" left={220} />
    </Popover.Group>
  ));
  await page.showsOnly("bold");
  setDisabled(true);
  flush();
  await page.press("italic");
  await page.showsOnly("italic");
  expect(log.said).toEqual([]);
  setDisabled(false);
  flush();
  await page.showsOnly("bold");
});

test("a member that left the page is not asked to close", async () => {
  const log = logged();
  const [mounted, setMounted] = createSignal(true);
  using page = pageOf(() => (
    <Popover.Group>
      <Show when={mounted()}>
        <Member name="bold" {...listeners(log)} defaultOpened />
      </Show>
      <Member name="italic" left={220} />
    </Popover.Group>
  ));
  await page.showsOnly("bold");
  setMounted(false);
  flush();
  await page.press("italic");
  await page.showsOnly("italic");
  expect(log.said).toEqual([]);
});

test("of two members that start open, the later one stays open", async () => {
  using page = pageOf(() => (
    <Popover.Group>
      <Member name="bold" defaultOpened />
      <Member name="italic" left={220} defaultOpened />
    </Popover.Group>
  ));
  await page.showsOnly("italic");
});

test("a Combobox is a member", async () => {
  const List = () => {
    const store = library.createCombobox();
    return (
      <Combobox store={store}>
        <Combobox.Target>
          <button
            data-testid="list"
            onClick={() => store.toggleDropdown()}
            style={{ ...besideEachOther, left: "220px" }}
            type="button"
          >
            List
          </button>
        </Combobox.Target>
        <Combobox.Dropdown data-testid="list-dropdown">Options</Combobox.Dropdown>
      </Combobox>
    );
  };
  using page = pageOf(() => (
    <Popover.Group>
      <Member name="bold" />
      <List />
    </Popover.Group>
  ));
  await page.press("bold");
  await page.showsOnly("bold");
  page.get("list").click();
  await page.showsOnly("list");
  page.get("bold").click();
  await page.showsOnly("bold");
});

test("a Menu is a member, and a press on another member closes it", async () => {
  const said: string[] = [];
  using page = pageOf(() => (
    <Popover.Group>
      <Member name="bold" />
      <Menu onChange={(opened) => said.push(`change:${opened}`)} onClose={() => said.push("close")}>
        <Menu.Target>
          <button data-testid="menu" style={{ ...besideEachOther, left: "220px" }} type="button">
            Menu
          </button>
        </Menu.Target>
        <Menu.Dropdown data-testid="menu-dropdown">
          <Menu.Item>Copy</Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </Popover.Group>
  ));
  await page.press("menu");
  await page.showsOnly("menu");
  page.get("bold").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
  await page.showsOnly("bold");
  expect(said).toEqual(["change:true", "change:false", "close"]);
});
