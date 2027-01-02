import { action, createSignal, flush, onSettled, Show } from "solid-js";
import { expect, test } from "vite-plus/test";
import { page as screen, userEvent } from "vite-plus/test/browser";
import type { MenuProps } from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { library, logged, refusesDiagnosticsInEveryTest, shown } from "#/tests/popover-pages.tsx";

const { Menu } = library;

refusesDiagnosticsInEveryTest();

const still = { duration: 0 } as const;

function fruits(props: MenuProps = {}) {
  const log = logged();
  const page = shown(() => (
    <>
      <button data-testid="beside" type="button">
        Beside
      </button>
      <Menu
        transitionProps={still}
        onChange={(opened) => log.said.push(`change ${opened}`)}
        onOpen={() => log.said.push("open")}
        onClose={() => log.said.push("close")}
        {...props}
      >
        <Menu.Target>
          <button data-testid="target" type="button">
            Fruit
          </button>
        </Menu.Target>
        <Menu.Dropdown data-testid="dropdown">
          <Menu.Label>Sweet</Menu.Label>
          <Menu.Item onClick={() => log.said.push("apple")}>Apple</Menu.Item>
          <Menu.Item disabled onClick={() => log.said.push("banana")}>
            Banana
          </Menu.Item>
          <Menu.Item data-disabled onClick={() => log.said.push("blueberry")}>
            Blueberry
          </Menu.Item>
          <Menu.Divider />
          <Menu.Item description="Sour">Cherry</Menu.Item>
          <Menu.Item component="a" href="#avocado">
            Avocado
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </>
  ));
  return { page, said: log.said };
}

const focused = () => document.activeElement?.textContent;
const press = async (keys: string) => {
  await userEvent.keyboard(keys);
  await atRest();
};
const item = (name: string) => screen.getByRole("menuitem", { name });
const isOpen = () => document.querySelector("[role=menu]") !== null;
const target = () => screen.getByTestId("target");

test("a press on the target opens the menu with the focus on it, and an item closes it and gives the focus back", async () => {
  const { page, said } = fruits();
  using _ = page;
  await userEvent.click(target());
  await atRest();
  expect(document.activeElement?.getAttribute("role")).toBe("menu");
  await userEvent.click(item("Apple"));
  await atRest();
  expect(isOpen()).toBe(false);
  expect(focused()).toBe("Fruit");
  expect(said).toEqual(["change true", "open", "apple", "change false", "close"]);
});

test("the arrow keys pass over a disabled item, stop on one with data-disabled, go round, and Home and End go to the ends", async () => {
  const { page } = fruits();
  using _ = page;
  await userEvent.click(target());
  await atRest();
  const reached: (string | null | undefined)[] = [];
  for (const key of [
    "ArrowDown",
    "ArrowDown",
    "ArrowDown",
    "ArrowDown",
    "ArrowDown",
    "ArrowUp",
    "Home",
    "End",
  ]) {
    await press(`{${key}}`);
    reached.push(focused());
  }
  expect(reached).toEqual([
    "Apple",
    "Blueberry",
    "CherrySour",
    "Avocado",
    "Apple",
    "Avocado",
    "Apple",
    "Avocado",
  ]);
});

test("without loop the arrow keys stop at the ends", async () => {
  const { page } = fruits({ loop: false });
  using _ = page;
  await userEvent.click(target());
  await atRest();
  await press("{End}");
  expect(focused(), "End from the dropdown").toBe("Avocado");
  await press("{ArrowDown}");
  expect(focused()).toBe("Avocado");
  await press("{Home}");
  await press("{ArrowUp}");
  expect(focused()).toBe("Apple");
});

for (const [how, hidden] of Object.entries({
  "display none": { display: "none" },
  hidden: { hidden: true },
} as const)) {
  test(`the keys pass over an item hidden by ${how}`, async () => {
    using _ = shown(() => (
      <Menu transitionProps={still} defaultOpened>
        <Menu.Target>
          <button type="button">Fruit</button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item {...hidden}>Ackee</Menu.Item>
          <Menu.Item>Apple</Menu.Item>
          <Menu.Item {...hidden}>Banana</Menu.Item>
          <Menu.Item>Cherry</Menu.Item>
          <Menu.Item {...hidden}>Date</Menu.Item>
        </Menu.Dropdown>
      </Menu>
    ));
    await atRest();
    const reached: (string | null | undefined)[] = [];
    for (const key of ["{ArrowDown}", "{ArrowDown}", "{ArrowDown}", "{End}", "{Home}", "b"]) {
      await press(key);
      reached.push(focused());
    }
    expect(reached).toEqual(["Apple", "Cherry", "Apple", "Cherry", "Apple", "Apple"]);
  });
}

test("Home, End and letters stay in a text field of the dropdown, and an arrow leaves it", async () => {
  using page = shown(() => (
    <Menu transitionProps={still} defaultOpened>
      <Menu.Target>
        <button type="button">Fruit</button>
      </Menu.Target>
      <Menu.Dropdown>
        <input aria-label="Filter" data-testid="field" />
        <Menu.Item>Apple</Menu.Item>
        <Menu.Item>Banana</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  ));
  await atRest();
  const field = page.get("field") as HTMLInputElement;
  await userEvent.click(field);
  await press("ab{Home}{End}");
  expect(document.activeElement).toBe(field);
  expect(field.value).toBe("ab");
  await press("{ArrowDown}");
  expect(focused()).toBe("Apple");
});

test("Tab stays inside an open menu whose items it reaches", async () => {
  const { page } = fruits({ menuItemTabIndex: 0 });
  using _ = page;
  await userEvent.click(target());
  await atRest();
  for (let presses = 0; presses < 8; presses += 1) {
    await userEvent.tab();
    expect(page.get("dropdown").contains(document.activeElement)).toBe(true);
  }
});

test("letters find an item by its label: one letter steps through the items, several start again from the first", async () => {
  const { page } = fruits();
  using _ = page;
  await userEvent.click(target());
  await atRest();
  await press("a");
  expect(focused()).toBe("Apple");
  await press("a");
  expect(focused()).toBe("Avocado");
  await press("{Escape}");
  await userEvent.click(target());
  await atRest();
  await press("{End}");
  await press("ap");
  expect(focused()).toBe("Apple");
  await press("{Escape}");
  await userEvent.click(target());
  await atRest();
  await press("b");
  expect(document.activeElement?.getAttribute("role")).toBe("menu");
});

test("a press on a disabled item does nothing", async () => {
  const { page, said } = fruits({ defaultOpened: true });
  using _ = page;
  await atRest();
  for (const name of ["Banana", "Blueberry"]) {
    (item(name).element() as HTMLElement).click();
  }
  await atRest();
  expect(isOpen()).toBe(true);
  expect(said).toEqual([]);
});

test("a focus that an item's onClick moves stays where it is", async () => {
  using page = shown(() => (
    <>
      <button data-testid="beside" type="button">
        Beside
      </button>
      <Menu transitionProps={still}>
        <Menu.Target>
          <button data-testid="target" type="button">
            Fruit
          </button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item onClick={() => page.get("beside").focus()}>Go beside</Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </>
  ));
  await userEvent.click(target());
  await atRest();
  await userEvent.click(item("Go beside"));
  await atRest();
  expect(isOpen()).toBe(false);
  expect(focused()).toBe("Beside");
});

test("closeMenuOnClick of an item comes before the menu's closeOnItemClick", async () => {
  using _ = shown(() => (
    <Menu transitionProps={still} closeOnItemClick={false} defaultOpened>
      <Menu.Target>
        <button type="button">Fruit</button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item>Stays</Menu.Item>
        <Menu.Item closeMenuOnClick>Closes</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  ));
  await atRest();
  await userEvent.click(item("Stays"));
  await atRest();
  expect(isOpen()).toBe(true);
  await userEvent.click(item("Closes"));
  await atRest();
  expect(isOpen()).toBe(false);
});

test("the pointer opens and closes the menu with trigger hover", async () => {
  const { page, said } = fruits({ trigger: "hover", closeDelay: 60 });
  using _ = page;
  await userEvent.hover(target());
  await atRest();
  expect(isOpen()).toBe(true);
  await userEvent.hover(item("Apple"));
  await atRest();
  expect(isOpen()).toBe(true);
  await userEvent.hover(screen.getByTestId("beside"));
  await expect.poll(isOpen).toBe(false);
  expect(said).toEqual(["change true", "open", "change false", "close"]);
});

test("a disabled menu ignores a press, and does not open once it is enabled again", async () => {
  const [disabled, setDisabled] = createSignal(true);
  const { page, said } = fruits({
    get disabled() {
      return disabled();
    },
  });
  using _ = page;
  await userEvent.click(target());
  setDisabled(false);
  flush();
  await atRest();
  expect(isOpen()).toBe(false);
  expect(said).toEqual([]);
});

test("an item that code presses in a closed menu that keeps it calls no onClose", () => {
  const { page, said } = fruits({ keepMounted: true });
  using _ = page;
  document.querySelector<HTMLElement>("[role=menuitem]")?.click();
  flush();
  expect(said).toEqual(["apple"]);
});

for (const controlled of [true, false]) {
  test(`a ${controlled ? "controlled" : "bare"} Menu that its own item removes says that it closes, and comes back closed`, async () => {
    const log = logged();
    const [opened, setOpened] = createSignal(false);
    const first = {
      changed: (next: boolean) => {
        log.said.push(`change ${next}`);
        setOpened(next);
      },
      closed: () => void log.said.push("close"),
    };
    const [row, setRow] = createSignal<typeof first | undefined>(first);
    const held = controlled
      ? {
          get opened() {
            return opened();
          },
        }
      : {};
    using page = shown(() => (
      <Show when={row()}>
        {(shownRow) => (
          <Menu
            {...held}
            transitionProps={still}
            onChange={shownRow().changed}
            onClose={shownRow().closed}
          >
            <Menu.Target>
              <button data-testid="target" type="button">
                Row
              </button>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item onClick={() => setRow(undefined)}>Delete</Menu.Item>
            </Menu.Dropdown>
          </Menu>
        )}
      </Show>
    ));
    await userEvent.click(target());
    await atRest();
    await userEvent.click(item("Delete"));
    await atRest();
    expect(page.find("target")).toBeNull();
    expect(log.said).toEqual(["change true", "change false", "close"]);
    setRow(first);
    await atRest();
    expect(page.find("target")).not.toBeNull();
    expect(isOpen()).toBe(false);
  });
}

const scripts = {
  onSettled: (press: () => void) => onSettled(press),
  "an action": (press: () => void) => {
    onSettled(() => {
      const run = action(function* () {
        press();
        yield Promise.resolve();
      });
      setTimeout(() => void run());
    });
  },
} as const;

for (const [where, runs] of Object.entries(scripts)) {
  test(`a click that code makes from ${where} opens the menu`, async () => {
    const Page = () => {
      let button: HTMLButtonElement | undefined;
      runs(() => button?.click());
      return (
        <Menu transitionProps={still}>
          <Menu.Target>
            <button ref={(element) => (button = element)} type="button">
              Fruit
            </button>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Item>Apple</Menu.Item>
          </Menu.Dropdown>
        </Menu>
      );
    };
    using _ = shown(() => <Page />);
    await expect.poll(isOpen).toBe(true);
  });
}

test("a panel that focuses its field as it appears closes a menu that takes focusin as a press outside", async () => {
  const [panel, setPanel] = createSignal(false);
  const Panel = () => {
    let field: HTMLInputElement | undefined;
    onSettled(() => field?.focus());
    return <input ref={(element) => (field = element)} aria-label="Field" />;
  };
  using _ = shown(() => (
    <>
      <Menu
        transitionProps={still}
        defaultOpened
        trapFocus={false}
        clickOutsideEvents={["focusin"]}
      >
        <Menu.Target>
          <button type="button">Fruit</button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item>Apple</Menu.Item>
        </Menu.Dropdown>
      </Menu>
      <Show when={panel()}>
        <Panel />
      </Show>
    </>
  ));
  await expect.poll(isOpen).toBe(true);
  setPanel(true);
  await expect.poll(isOpen).toBe(false);
});

test.each([true, false])(
  "a press on an item of a menu that the pointer opened, with returnFocus %s, gives the focus to the target only with it, and scrolls nothing",
  async (returnFocus) => {
    const { page } = fruits({ trigger: "hover", returnFocus, trapFocus: false });
    using _ = page;
    const button = page.get("target");
    button.style.marginBottom = "3000px";
    await userEvent.hover(target());
    await atRest();
    (item("Apple").element() as HTMLElement).focus({ preventScroll: true });
    scrollTo({ top: 500, behavior: "instant" });
    const before = scrollY;
    expect(before).toBeGreaterThan(0);
    (item("Apple").element() as HTMLElement).click();
    await atRest();
    expect(document.activeElement === button).toBe(returnFocus);
    expect(scrollY).toBe(before);
  },
);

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
