import { createSignal, For, flush, Show } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { commands, page as screen, userEvent } from "vite-plus/test/browser";
import type { MenubarController, MenubarProps } from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { library, logged, shown } from "#/tests/popover-pages.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { createMenubar, DirectionProvider, Menu, Menubar, Modal, OsechiProvider, Popover } = library;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(async () => {
  await userEvent.unhover(document.body);
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  expect(gate.finishDescribed()).toEqual([]);
});

const names = ["File", "Edit", "View"] as const;

const itemsOf: Readonly<Record<string, readonly string[]>> = {
  File: ["New", "Open", "Close"],
  Edit: ["Undo", "Redo"],
  View: ["Zoom in", "Zoom out"],
};

function Names(props: { readonly off?: string; readonly names?: readonly string[] }) {
  return (
    <For each={props.names ?? names}>
      {(name) => (
        <Menubar.Menu>
          <Menubar.Target disabled={props.off === name}>{name}</Menubar.Target>
          <Menubar.Dropdown data-testid={`${name} list`}>
            <For each={itemsOf[name]}>{(item) => <Menu.Item>{item}</Menu.Item>}</For>
          </Menubar.Dropdown>
        </Menubar.Menu>
      )}
    </For>
  );
}

const target = (name: string) =>
  screen.getByRole("menuitem", { name, exact: true }).element() as HTMLElement;

async function typeWithinOneName(keys: string) {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  try {
    await userEvent.keyboard(keys);
  } finally {
    vi.useRealTimers();
  }
}

const openLists = () =>
  [...document.querySelectorAll<HTMLElement>('[role="menu"]:popover-open')].map((list) =>
    list.dataset.testid?.replace(" list", ""),
  );

const focused = () => document.activeElement?.textContent;

const tabStops = () =>
  [...document.querySelectorAll<HTMLElement>("[data-menubar-target]")]
    .filter((each) => each.tabIndex === 0)
    .map(({ textContent }) => textContent);

function bar(props: MenubarProps = {}, off?: string) {
  const log = logged();
  const page = shown(() => (
    <>
      <button type="button">Before</button>
      <Menubar
        aria-label="Document"
        onOpenChange={(index) => log.said.push(String(index))}
        {...props}
      >
        <Names off={off} />
      </Menubar>
      <button type="button">After</button>
    </>
  ));
  return { ...page, log };
}

const shows = (...lists: string[]) => expect.poll(openLists).toEqual(lists);
const focuses = (name: string) => expect.poll(focused).toBe(name);

test("a press opens a menu and the next closes it, and the pointer on another target opens that one instead", async () => {
  using page = bar();
  await userEvent.hover(target("Edit"));
  await shows();
  await userEvent.click(target("File"));
  await shows("File");
  await userEvent.hover(target("Edit"));
  await shows("Edit");
  await focuses("Edit");
  await userEvent.click(target("Edit"));
  await shows();
  expect(page.log.said).toEqual(["0", "1", "null"]);
});

test("the arrow keys, Home and End go from target to target, pass over a disabled one, and take the open menu along", async () => {
  using page = bar({}, "Edit");
  target("File").focus();
  await userEvent.keyboard("{ArrowRight}");
  await focuses("View");
  await userEvent.keyboard("{ArrowRight}");
  await focuses("File");
  await userEvent.keyboard("{End}");
  await focuses("View");
  await userEvent.keyboard("{Home}");
  await focuses("File");
  await shows();
  await userEvent.click(target("File"));
  await shows("File");
  await userEvent.keyboard("{ArrowLeft}");
  await shows("View");
  await focuses("View");
  expect(tabStops()).toEqual(["View"]);
  expect(page.log.said).toEqual(["0", "2"]);
});

test("ArrowDown, Enter and Space open a menu at its first item and ArrowUp at its last", async () => {
  using _ = bar();
  for (const [key, item] of [
    ["{ArrowDown}", "New"],
    ["{Enter}", "New"],
    ["[Space]", "New"],
    ["{ArrowUp}", "Close"],
  ]) {
    target("File").focus();
    await userEvent.keyboard(key);
    await focuses(item);
    await shows("File");
    await userEvent.keyboard("{Escape}");
    await focuses("File");
    await shows();
  }
});

test("in an open menu the arrow keys to the side open the next menu at its first item, Escape goes back to its target, and Tab leaves the bar", async () => {
  using _ = bar();
  target("File").focus();
  await userEvent.keyboard("{ArrowDown}{ArrowRight}");
  await focuses("Undo");
  await shows("Edit");
  await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
  await focuses("Zoom in");
  await userEvent.keyboard("{Escape}");
  await focuses("View");
  await shows();
  await userEvent.keyboard("{ArrowDown}");
  await focuses("Zoom in");
  await userEvent.keyboard("{Tab}");
  await focuses("After");
  await shows();
  await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
  await focuses("View");
});

test("one ref on a Menubar, on its target and on its menu is called once for each, with its own element", () => {
  const given: Element[] = [];
  const ref = (element: Element) => given.push(element);
  using _ = shown(() => (
    <Menubar ref={ref}>
      <Menubar.Menu keepMounted withinPortal={false}>
        <Menubar.Target ref={ref}>File</Menubar.Target>
        <Menubar.Dropdown ref={ref} />
      </Menubar.Menu>
    </Menubar>
  ));
  expect(given.map(({ role }) => String(role)).sort()).toEqual(["menu", "menubar", "menuitem"]);
});

test("a press held near the edge of a wide target opens its menu", async () => {
  using _ = bar();
  target("File").style.minWidth = "300px";
  target("File").dataset.pressedHere = "";
  await atRest();
  await commands.holdNearTheEdge("[data-pressed-here]");
  await commands.releasePress();
  await shows("File");
});

test("a letter goes to the next target that starts with it, and takes the open menu along", async () => {
  using _ = bar();
  target("File").focus();
  await userEvent.keyboard("v");
  await focuses("View");
  await userEvent.click(target("View"));
  await userEvent.keyboard("e");
  await focuses("Edit");
  await shows("Edit");
});

test("letters typed one after the other go to the name that starts with all of them", async () => {
  using _ = shown(() => (
    <Menubar>
      <Names names={["File", "Video", "View"]} />
    </Menubar>
  ));
  target("File").focus();
  await typeWithinOneName("vie");
  await focuses("View");
});

test("the arrow keys give the focus to the target of a menu with no item that takes it, and go on from there", async () => {
  using _ = shown(() => (
    <Menubar>
      <Names names={["File"]} />
      <Menubar.Menu>
        <Menubar.Target>Empty</Menubar.Target>
        <Menubar.Dropdown data-testid="Empty list">
          <Menu.Item disabled>Nothing</Menu.Item>
        </Menubar.Dropdown>
      </Menubar.Menu>
      <Names names={["View"]} />
    </Menubar>
  ));
  target("File").focus();
  await userEvent.keyboard("{ArrowDown}");
  await focuses("New");
  await userEvent.keyboard("{ArrowRight}");
  await shows("Empty");
  await focuses("Empty");
  await userEvent.keyboard("{ArrowRight}");
  await shows("View");
});

test("a Menubar.Menu with disabled does not open, and the arrow keys pass over it", async () => {
  const told: (number | null)[] = [];
  using _ = shown(() => (
    <Menubar onOpenChange={(index) => void told.push(index)}>
      <Names names={["File"]} />
      <Menubar.Menu disabled>
        <Menubar.Target>Edit</Menubar.Target>
        <Menubar.Dropdown>
          <Menu.Item>Undo</Menu.Item>
        </Menubar.Dropdown>
      </Menubar.Menu>
      <Names names={["View"]} />
    </Menubar>
  ));
  await atRest();
  target("Edit").click();
  flush();
  expect(target("Edit").getAttribute("aria-expanded")).toBe("false");
  expect(target("Edit").getAttribute("aria-disabled")).toBe("true");
  expect(told).toEqual([]);
  target("File").focus();
  await userEvent.keyboard("{ArrowRight}");
  await focuses("View");
});

test("a menu that is disabled while it is open no longer counts as open, and no command opens it", async () => {
  const made: MenubarController[] = [];
  const told: (number | null)[] = [];
  const [isOff, setIsOff] = createSignal(false);
  using _ = shown(() => {
    const controller = createMenubar({ onOpenChange: (index) => void told.push(index) });
    made.push(controller);
    return (
      <Menubar controller={controller}>
        <Names names={["File"]} />
        <Menubar.Menu disabled={isOff()}>
          <Menubar.Target>Edit</Menubar.Target>
          <Menubar.Dropdown data-testid="Edit list">
            <Menu.Item>Undo</Menu.Item>
          </Menubar.Dropdown>
        </Menubar.Menu>
        <Names names={["View"]} />
      </Menubar>
    );
  });
  const [menus] = made;
  flush();
  menus.openMenu(1);
  menus.focusMenuItem(1);
  await focuses("Undo");
  setIsOff(true);
  flush();
  await shows();
  await focuses("File");
  expect(menus.getOpenIndex()).toBe(null);
  expect(menus.isMenuOpen(1)).toBe(false);
  await userEvent.hover(target("View"));
  await atRest();
  expect(openLists()).toEqual([]);
  await userEvent.click(target("View"));
  await shows("View");
  told.length = 0;
  menus.openMenu(1);
  flush();
  await atRest();
  expect(openLists()).toEqual(["View"]);
  expect(told).toEqual([]);
});

test("Shift in the middle of a name keeps the letters typed before it", async () => {
  using _ = shown(() => (
    <Menubar>
      <Names names={["McAdams", "McBride", "Build"]} />
    </Menubar>
  ));
  target("McAdams").focus();
  await typeWithinOneName("mc{Shift>}B{/Shift}");
  await focuses("McBride");
});

test("with trapFocus Tab on an item closes the menu and leaves the Menubar", async () => {
  using _ = shown(() => (
    <>
      <Menubar>
        <Menubar.Menu trapFocus>
          <Menubar.Target>File</Menubar.Target>
          <Menubar.Dropdown data-testid="File list">
            <Menu.Item>New</Menu.Item>
          </Menubar.Dropdown>
        </Menubar.Menu>
      </Menubar>
      <input aria-label="after" />
    </>
  ));
  target("File").focus();
  await userEvent.keyboard("{ArrowDown}");
  await focuses("New");
  await userEvent.keyboard("{Tab}");
  await shows();
  expect(document.activeElement).toBe(document.querySelector("input"));
});

test("a key that opens a menu leaves the page where it is, and shows an item further down in a list that scrolls", async () => {
  using page = shown(() => (
    <>
      <Menubar>
        <Menubar.Menu>
          <Menubar.Target>File</Menubar.Target>
          <Menubar.Dropdown
            data-testid="File list"
            style={{ "max-height": "6rem", "overflow-y": "auto" }}
          >
            <For each={["New", "Open", "Save", "Print", "Close"]}>
              {(name) => <Menu.Item>{name}</Menu.Item>}
            </For>
          </Menubar.Dropdown>
        </Menubar.Menu>
        <Names names={["View"]} />
      </Menubar>
      <div style={{ height: "300vh" }} />
    </>
  ));
  await userEvent.click(target("File"));
  await shows("File");
  await userEvent.click(target("File"));
  await shows();
  await userEvent.keyboard("{ArrowDown}");
  await focuses("New");
  await atRest();
  expect(window.scrollY).toBe(0);
  await userEvent.keyboard("{Escape}{ArrowUp}");
  await focuses("Close");
  await expect
    .poll(() => {
      const list = page.get("File list").getBoundingClientRect();
      const item = document.activeElement?.getBoundingClientRect();
      return item !== undefined && item.top >= list.top && item.bottom <= list.bottom;
    })
    .toBe(true);
  expect(window.scrollY).toBe(0);
});

test("one tap on another target opens its menu while the open one stays at a press outside", async () => {
  using _ = shown(() => (
    <Menubar defaultOpenIndex={0}>
      <Menubar.Menu closeOnClickOutside={false}>
        <Menubar.Target>File</Menubar.Target>
        <Menubar.Dropdown data-testid="File list">
          <Menu.Item>New</Menu.Item>
        </Menubar.Dropdown>
      </Menubar.Menu>
      <Names names={["Edit"]} />
    </Menubar>
  ));
  await shows("File");
  const edit = target("Edit");
  edit.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "touch" }));
  edit.dispatchEvent(new MouseEvent("mouseenter"));
  flush();
  edit.click();
  await shows("Edit");
});

test("an item that is pressed closes the menu, and the focus goes to its target when the list had it", async () => {
  using _ = bar();
  target("File").focus();
  await userEvent.keyboard("{ArrowDown}");
  await focuses("New");
  await userEvent.keyboard("{Enter}");
  await focuses("File");
  await shows();
});

test("with trigger hover the pointer opens a menu, a press keeps it, and it closes soon after the pointer has left", async () => {
  using page = bar({ trigger: "hover" });
  await userEvent.hover(screen.getByText("Before"));
  await atRest();
  await shows();
  page.log.said.length = 0;
  await userEvent.hover(target("File"));
  await shows("File");
  expect(focused()).not.toBe("File");
  await userEvent.click(target("File"));
  await shows("File");
  await userEvent.hover(screen.getByText("New", { exact: true }));
  await atRest();
  await shows("File");
  await userEvent.hover(screen.getByText("Before"));
  await shows();
  expect(page.log.said).toEqual(["0", "null"]);
});

test("from right to left ArrowLeft goes to the next menu", async () => {
  using _ = shown(() => (
    <DirectionProvider initialDirection="rtl">
      <div dir="rtl">
        <Menubar>
          <Names />
        </Menubar>
      </div>
    </DirectionProvider>
  ));
  target("File").focus();
  await userEvent.keyboard("{ArrowLeft}");
  await focuses("Edit");
  await userEvent.keyboard("{ArrowDown}{ArrowLeft}");
  await focuses("Zoom in");
});

test("a Menubar that the app holds asks, and moves only when the app does", async () => {
  const [open, setOpen] = createSignal<number | null>(null);
  using page = bar({
    get openIndex() {
      return open();
    },
  });
  await userEvent.click(target("File"));
  await shows();
  expect(page.log.said).toEqual(["0"]);
  setOpen(1);
  flush();
  await shows("Edit");
  expect(tabStops()).toEqual(["Edit"]);
  setOpen(null);
  flush();
  await shows();
  expect(tabStops()).toEqual(["Edit"]);
});

test("menus that come, go and change places keep their order on the page", async () => {
  const [order, setOrder] = createSignal<readonly string[]>(["Edit", "View"]);
  using _ = shown(() => (
    <Menubar defaultOpenIndex={0}>
      <Show when={order().length === 3}>
        <Names names={["File"]} />
      </Show>
      <Names names={order().filter((name) => name !== "File")} />
    </Menubar>
  ));
  await shows("Edit");
  setOrder(["File", "View", "Edit"]);
  flush();
  await shows("File");
  target("File").focus();
  await userEvent.keyboard("{ArrowRight}");
  await focuses("View");
});

test("a menu that the app closes or replaces gives the focus in its list to its own target, and Escape closes the one that the app opened", async () => {
  const [openIndex, setOpenIndex] = createSignal<number | null>(null);
  using _ = shown(() => (
    <Menubar openIndex={openIndex()} onOpenChange={(index) => setOpenIndex(index)}>
      <Names />
    </Menubar>
  ));
  target("File").focus();
  await userEvent.keyboard("{ArrowDown}");
  await focuses("New");
  setOpenIndex(2);
  await shows("View");
  await focuses("File");
  await userEvent.keyboard("{Escape}");
  await shows();
  await userEvent.keyboard("{ArrowDown}");
  await focuses("New");
  setOpenIndex(null);
  await shows();
  await focuses("File");
});

test("a controller given later takes the menus over from the Menubar's own state, and the Menubar shows its open menu", async () => {
  const made: MenubarController[] = [];
  const [isGiven, setGiven] = createSignal(false);
  using page = shown(() => {
    const controller = createMenubar();
    made.push(controller);
    return (
      <Menubar openIndex={1} controller={isGiven() ? controller : undefined}>
        <Names />
      </Menubar>
    );
  });
  await shows("Edit");
  target("Edit").focus();
  await userEvent.keyboard("{ArrowDown}");
  await focuses("Undo");
  setGiven(true);
  await shows();
  await focuses("Edit");
  made[0].openMenu(2);
  await shows("View");
  expect(page.get("View list").getAttribute("role")).toBe("menu");
});

test("Menubar.Menu follows a default that the provider's theme changes", async () => {
  const [width, setWidth] = createSignal(200);
  using page = shown(() => (
    <OsechiProvider
      theme={{
        components: { MenubarMenu: Menubar.Menu.extend({ defaultProps: { width: width() } }) },
      }}
    >
      <Menubar defaultOpenIndex={0}>
        <Names />
      </Menubar>
    </OsechiProvider>
  ));
  const shownWidth = () => getComputedStyle(page.get("File list")).width;
  await shows("File");
  await expect.poll(shownWidth).toBe("200px");
  setWidth(260);
  await expect.poll(shownWidth).toBe("260px");
});

test("createMenubar opens, closes and focuses the menus from outside, and tells each at the call", async () => {
  const made: MenubarController[] = [];
  const told: (number | null)[] = [];
  using _ = shown(() => {
    const controller = createMenubar({
      loop: false,
      onOpenChange: (index) => void told.push(index),
    });
    made.push(controller);
    return (
      <Menubar controller={controller}>
        <Names off="Edit" />
      </Menubar>
    );
  });
  const [menus] = made;
  flush();
  expect([menus.getMenuCount(), menus.getEnabledIndexes()]).toEqual([3, [0, 2]]);
  menus.openMenu(2);
  menus.focusMenuItem(2, "last");
  expect([menus.getOpenIndex(), menus.getActiveIndex(), menus.getOpenSource()]).toEqual([
    2,
    2,
    "click",
  ]);
  await shows("View");
  await focuses("Zoom out");
  menus.focusNextMenu();
  await focuses("View");
  menus.focusPreviousMenu();
  await shows("File");
  menus.focusLastMenu();
  menus.focusFirstMenu();
  await focuses("File");
  await shows("File");
  menus.toggleMenu(0);
  await shows();
  menus.toggleMenu(0, "hover");
  expect(menus.getOpenSource()).toBe("hover");
  menus.setOpenIndex(null);
  menus.setActiveIndex(2);
  flush();
  expect([menus.activeIndex(), menus.openIndex(), menus.isMenuOpen(0)]).toEqual([2, null, false]);
  expect(tabStops()).toEqual(["View"]);
  expect(told).toEqual([2, 0, 2, 0, null, 0, null]);
});

test("focusMenuItem waits for a menu that is hidden while its target is scrolled away, and leaves the focus alone once the user has moved it", async () => {
  const made: MenubarController[] = [];
  using _ = shown(() => {
    const controller = createMenubar();
    made.push(controller);
    return (
      <>
        <input aria-label="elsewhere" style={{ position: "fixed" }} />
        <div style={{ "padding-block": "300vh" }}>
          <Menubar controller={controller}>
            <Names />
          </Menubar>
        </div>
      </>
    );
  });
  const [menus] = made;
  const isHidden = () => document.querySelector("[role=menu]")?.checkVisibility() === false;
  const openAt = (menu: number) => {
    menus.openMenu(menu);
    menus.focusMenuItem(menu, "last");
  };
  flush();
  openAt(2);
  await expect.poll(isHidden).toBe(true);
  target("View").scrollIntoView({ block: "center", behavior: "instant" });
  await focuses("Zoom out");
  menus.closeMenu();
  await shows();
  window.scrollTo({ top: 0, behavior: "instant" });
  openAt(0);
  await expect.poll(isHidden).toBe(true);
  const elsewhere = document.querySelector("input");
  elsewhere?.focus();
  target("File").scrollIntoView({ block: "center", behavior: "instant" });
  await expect.poll(isHidden).toBe(false);
  await shows("File");
  expect(document.activeElement).toBe(elsewhere);
});

test("an item that focusMenuItem focused does not take the focus back when the list changes after the user has left it", async () => {
  const made: MenubarController[] = [];
  const [names, setNames] = createSignal<readonly string[]>(["New"]);
  using _ = shown(() => {
    const controller = createMenubar();
    made.push(controller);
    return (
      <Menubar controller={controller}>
        <Menubar.Menu>
          <Menubar.Target>File</Menubar.Target>
          <Menubar.Dropdown data-testid="File list">
            <For each={names()}>{(name) => <Menu.Item>{name}</Menu.Item>}</For>
          </Menubar.Dropdown>
        </Menubar.Menu>
      </Menubar>
    );
  });
  const [menus] = made;
  flush();
  menus.openMenu(0);
  menus.focusMenuItem(0);
  await focuses("New");
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  await atRest();
  setNames(["Close", "Open"]);
  flush();
  await expect.poll(() => document.querySelectorAll("[role=menu] [role=menuitem]").length).toBe(2);
  await atRest();
  expect(document.activeElement).toBe(document.body);
});

test("setActiveIndex changes nothing while a menu is open", async () => {
  const made: MenubarController[] = [];
  using _ = shown(() => {
    const controller = createMenubar({ defaultOpenIndex: 1 });
    made.push(controller);
    return (
      <Menubar controller={controller}>
        <Names />
      </Menubar>
    );
  });
  const [menus] = made;
  await shows("Edit");
  menus.setActiveIndex(2);
  flush();
  expect(menus.getActiveIndex()).toBe(1);
  expect(tabStops()).toEqual(["Edit"]);
});

test("Escape on the target of an open menu closes the menu and not the modal around it", async () => {
  const closed: string[] = [];
  using _ = shown(() => (
    <Modal opened onClose={() => closed.push("modal")}>
      <Menubar>
        <Names />
      </Menubar>
    </Modal>
  ));
  await userEvent.click(target("File"));
  await shows("File");
  target("File").focus();
  await userEvent.keyboard("{Escape}");
  await shows();
  expect(closed).toEqual([]);
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => closed).toEqual(["modal"]);
});

test("a Menubar in a Popover.Group closes its open menu when a key pressed in the bar opens another member", async () => {
  const [searches, setSearches] = createSignal(false);
  using _page = shown(() => (
    <div onKeyDown={({ key }) => key === "F2" && setSearches(true)}>
      <Popover.Group>
        <Menubar aria-label="Document">
          <Names />
        </Menubar>
        <Popover onChange={(next) => setSearches(next)} opened={searches()}>
          <Popover.Target>
            <button type="button">Search</button>
          </Popover.Target>
          <Popover.Dropdown data-testid="search">Results</Popover.Dropdown>
        </Popover>
      </Popover.Group>
    </div>
  ));
  await userEvent.click(target("File"));
  await shows("File");
  await userEvent.keyboard("{ArrowDown}");
  await focuses("New");
  await userEvent.keyboard("{F2}");
  await expect.element(screen.getByTestId("search")).toBeVisible();
  await shows();
  await userEvent.click(target("Edit"));
  await shows("Edit");
  await expect.element(screen.getByTestId("search")).not.toBeInTheDocument();
});
