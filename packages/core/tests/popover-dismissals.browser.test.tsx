import { createSignal, flush, Show } from "solid-js";
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { PopoverProps } from "#/src/index.ts";
import { framesDrawn } from "#/tests/moments.ts";
import { basic, library, listeners, logged, shown } from "#/tests/popover-pages.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { Modal, Popover } = library;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  expect(gate.finishDescribed()).toEqual([]);
});

const inTheNextTask = () => new Promise((resolve) => setTimeout(resolve));

function errorsOfThePage() {
  const errors: string[] = [];
  const hear = (event: ErrorEvent) => {
    event.preventDefault();
    errors.push(event.message);
  };
  window.addEventListener("error", hear);
  onTestFinished(() => window.removeEventListener("error", hear));
  return errors;
}

function holdingPressesBack() {
  const hold = (event: Event) => event.preventDefault();
  window.addEventListener("pointerdown", hold, { capture: true });
  onTestFinished(() => window.removeEventListener("pointerdown", hold, { capture: true }));
  return async (element: Element) => {
    element.dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, cancelable: true, composed: true }),
    );
    await inTheNextTask();
    flush();
  };
}

const atOnce = { transitionProps: { duration: 0 } } as const;

test("a press that another layer keeps from the page closes the Popover from outside, and not from its dropdown or its target", async () => {
  const press = holdingPressesBack();
  using page = basic({ ...atOnce, defaultOpened: true });
  await page.opens();
  await press(page.get("input"));
  expect(page.isOpen(), "in the dropdown").toBe(true);
  await press(page.get("target"));
  expect(page.isOpen(), "on the target").toBe(true);
  await press(page.get("after"));
  await page.closes();
});

test("a press that another layer keeps from the page asks a Popover only while clickOutsideEvents names mousedown", async () => {
  const press = holdingPressesBack();
  const log = logged();
  const [events, setEvents] = createSignal<PopoverProps["clickOutsideEvents"]>(["mousedown"]);
  using page = shown(() => (
    <>
      <Popover {...atOnce} onDismiss={log.say("always")} opened>
        <Popover.Target>
          <button type="button">Target</button>
        </Popover.Target>
      </Popover>
      <Popover {...atOnce} clickOutsideEvents={events()} onDismiss={log.say("mousedown")} opened>
        <Popover.Target>
          <button type="button">Target</button>
        </Popover.Target>
      </Popover>
    </>
  ));
  await press(page.host);
  expect(log.said.splice(0).toSorted()).toEqual(["always", "mousedown"]);
  setEvents(["touchstart"]);
  flush();
  await press(page.host);
  expect(log.said).toEqual(["always"]);
});

test("a right press on an area whose menu was turned off is outside the open Popover", async () => {
  const [off, setOff] = createSignal(false);
  using page = basic({ ...atOnce, defaultOpened: true }, undefined, () => (
    <Popover.ContextMenu disabled={off()}>
      <div data-testid="area">Area</div>
    </Popover.ContextMenu>
  ));
  await page.opens();
  const press = () =>
    page
      .get("area")
      .dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 2, cancelable: true }));
  press();
  await inTheNextTask();
  expect(page.isOpen(), "on").toBe(true);
  setOff(true);
  flush();
  press();
  await page.closes();
});

type Focused = "input" | "before" | "after" | "target" | "nothing";

test.for<{ name: string; from: Focused; to: Focused; popover?: Partial<PopoverProps> }>([
  { name: "from the dropdown to the target", from: "input", to: "target" },
  { name: "nowhere from another button", from: "before", to: "before" },
  { name: "nowhere from the page", from: "nothing", to: "nothing" },
  {
    name: "where the app puts it",
    from: "input",
    to: "after",
    popover: {
      onDismiss: () => document.querySelector<HTMLElement>('[data-testid="after"]')?.focus(),
    },
  },
  {
    name: "nowhere when the app keeps the dropdown open",
    from: "input",
    to: "input",
    popover: { opened: true },
  },
])(
  "a press that another layer keeps from the page moves the focus $name",
  async ({ from, to, popover }) => {
    const press = holdingPressesBack();
    using page = basic({ ...atOnce, defaultOpened: true, ...popover });
    await page.opens();
    if (from === "nothing") (document.activeElement as HTMLElement | null)?.blur();
    else page.get(from).focus();
    await press(document.documentElement);
    expect(page.isOpen()).toBe(popover?.opened === true);
    expect(document.activeElement).toBe(to === "nothing" ? document.body : page.get(to));
  },
);

test("the focus that goes back to a target out of view does not scroll the page", async () => {
  const press = holdingPressesBack();
  using page = basic({ ...atOnce, defaultOpened: true }, { left: 150, top: 3000 });
  await page.opens();
  page.get("input").focus({ preventScroll: true });
  window.scrollTo(0, 0);
  await press(document.documentElement);
  await page.closes();
  expect(document.activeElement).toBe(page.get("target"));
  expect(window.scrollY).toBe(0);
});

test("a press that another layer keeps from the page closes a Popover that has only a target, or only an area, with no error", async () => {
  const errors = errorsOfThePage();
  const press = holdingPressesBack();
  const log = logged();
  using bare = shown(() => (
    <Popover {...atOnce} defaultOpened onDismiss={log.say("bare")}>
      <Popover.Target>
        <button type="button">Target</button>
      </Popover.Target>
    </Popover>
  ));
  await press(bare.host);
  expect(log.said).toEqual(["bare"]);
  using page = shown(() => (
    <Popover {...atOnce} defaultOpened onDismiss={log.say("area")}>
      <Popover.ContextMenu>
        <div data-testid="area">Area</div>
      </Popover.ContextMenu>
      <Popover.Dropdown aria-label="Actions" data-testid="dropdown">
        <button data-testid="action" type="button">
          Rename
        </button>
      </Popover.Dropdown>
    </Popover>
  ));
  await expect.poll(() => page.find("dropdown")?.matches(":popover-open")).toBe(true);
  page.get("action").focus();
  page.get("action").dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
  await press(page.get("action"));
  expect(log.said, "in the dropdown").toEqual(["bare"]);
  await press(document.documentElement);
  expect(log.said).toEqual(["bare", "area"]);
  expect(errors).toEqual([]);
});

test("a Popover that another one's onDismiss takes off the page asks for nothing at the same press", async () => {
  const press = holdingPressesBack();
  const log = logged();
  const [kept, setKept] = createSignal(true);
  const target = () => (
    <Popover.Target>
      <button type="button">Target</button>
    </Popover.Target>
  );
  using _page = shown(() => (
    <>
      <Show when={kept()}>
        <Popover {...atOnce} {...listeners(log)} defaultOpened>
          {target()}
        </Popover>
      </Show>
      <Popover
        {...atOnce}
        defaultOpened
        onDismiss={() => {
          log.said.push("the other");
          setKept(false);
          flush();
        }}
      >
        {target()}
      </Popover>
    </>
  ));
  await press(document.documentElement);
  expect(log.said).toEqual(["the other"]);
});

test("without returnFocus a press on the blank page leaves the focus on nothing", async () => {
  using page = basic({ ...atOnce });
  await userEvent.click(page.get("target"));
  await page.opens();
  page.get("input").focus();
  await userEvent.click(document.documentElement, { position: { x: 5, y: 400 } });
  await page.closes();
  await framesDrawn();
  expect(document.activeElement).toBe(document.body);
});

test("a press that onDismiss sends to the target opens the Popover again, and each change is told once", async () => {
  const log = logged();
  using page = basic({
    ...atOnce,
    ...listeners(log),
    defaultOpened: true,
    onDismiss: () => {
      log.said.push("dismiss");
      flush();
      page.get("target").click();
      log.said.push("pressed");
    },
  });
  await page.opens();
  page.get("after").dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
  await inTheNextTask();
  flush();
  expect(page.isOpen()).toBe(true);
  expect(log.said).toEqual(["change:false", "dismiss", "change:true", "pressed", "close", "open"]);
});

test("a delay before the enter transition puts its end after onOpen also with a duration of 0", async () => {
  const log = logged();
  using page = basic({
    onOpen: log.say("open"),
    onEnterTransitionEnd: log.say("enter end"),
    transitionProps: { duration: 0, enterDelay: 40 },
  });
  page.get("target").click();
  await page.opens();
  await expect.poll(() => log.said).toEqual(["open", "enter end"]);
});

test("Escape in a dropdown that stays open for it, or beside the dropdown, asks the Modal around", async () => {
  const log = logged();
  const [closes, setCloses] = createSignal(false);
  using page = shown(() => (
    <Modal label="Modal" opened onClose={log.say("modal")}>
      <input aria-label="Beside" data-testid="beside" />
      <Popover {...atOnce} closeOnEscape={closes()} defaultOpened onDismiss={log.say("popover")}>
        <Popover.Target>
          <button type="button">Target</button>
        </Popover.Target>
        <Popover.Dropdown data-testid="dropdown">
          <input aria-label="Name" data-testid="input" />
        </Popover.Dropdown>
      </Popover>
    </Modal>
  ));
  await expect.poll(() => page.find("dropdown")?.matches(":popover-open")).toBe(true);
  page.get("input").focus();
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => log.said, { message: "in the dropdown" }).toEqual(["modal"]);
  setCloses(true);
  flush();
  page.get("beside").focus();
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => log.said, { message: "beside it" }).toEqual(["modal", "modal"]);
  expect(page.get("dropdown").matches(":popover-open")).toBe(true);
});

test("Escape in a dropdown with closeOnEscape false, heard by a field that keeps it, closes the Popover around", async () => {
  const log = logged();
  using page = shown(() => (
    <Popover {...atOnce} defaultOpened onDismiss={log.say("outer")}>
      <Popover.Target>
        <button type="button">Outer</button>
      </Popover.Target>
      <Popover.Dropdown data-testid="outer">
        <Popover
          {...atOnce}
          closeOnEscape={false}
          defaultOpened
          withinPortal={false}
          onDismiss={log.say("inner")}
        >
          <Popover.Target>
            <button type="button">Inner</button>
          </Popover.Target>
          <Popover.Dropdown data-testid="inner">
            <input
              aria-label="Name"
              data-testid="input"
              ref={(field) => {
                field.addEventListener("keydown", (event) => event.stopPropagation());
              }}
            />
          </Popover.Dropdown>
        </Popover>
      </Popover.Dropdown>
    </Popover>
  ));
  await expect.poll(() => page.find("inner")?.matches(":popover-open")).toBe(true);
  page.get("input").focus();
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => log.said).toEqual(["outer"]);
});

test("Escape in a field that goes away with it closes the Popover alone, and leaves the Modal around open", async () => {
  const log = logged();
  const [edits, setEdits] = createSignal(true);
  using page = shown(() => (
    <Modal label="Modal" opened onClose={log.say("modal")}>
      <Popover {...atOnce} defaultOpened onDismiss={log.say("popover")}>
        <Popover.Target>
          <button type="button">Target</button>
        </Popover.Target>
        <Popover.Dropdown data-testid="dropdown">
          <Show when={edits()}>
            <input
              aria-label="Name"
              data-testid="input"
              onKeyDown={() => {
                setEdits(false);
                flush();
              }}
            />
          </Show>
        </Popover.Dropdown>
      </Popover>
    </Modal>
  ));
  await expect.poll(() => page.find("dropdown")?.matches(":popover-open")).toBe(true);
  page.get("input").focus();
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => page.find("dropdown")).toBe(null);
  await inTheNextTask();
  expect(log.said).toEqual(["popover"]);
});

test("the browser's back on a phone dismisses the open Popover and gives focus back, and leaves one with closeOnEscape false open", async () => {
  const watchers: EventTarget[] = [];
  class Watcher extends EventTarget {
    constructor() {
      super();
      watchers.push(this);
    }
    destroy() {
      watchers.splice(watchers.indexOf(this), 1);
    }
  }
  vi.stubGlobal("CloseWatcher", Watcher);
  onTestFinished(() => void vi.unstubAllGlobals());
  const phone = vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Android");
  onTestFinished(() => phone.mockRestore());
  const isOpenAfterBack = async () => {
    watchers.at(-1)?.dispatchEvent(new Event("cancel", { cancelable: true }));
    await inTheNextTask();
    flush();
    return page.isOpen();
  };
  const log = logged();
  using page = basic({ ...atOnce, ...listeners(log) });
  await userEvent.click(page.get("target"));
  await page.opens();
  page.get("input").focus();
  await expect.poll(isOpenAfterBack).toBe(false);
  expect(document.activeElement).toBe(page.get("target"));
  expect(log.said).toEqual(["change:true", "open", "change:false", "dismiss", "close"]);
  page.setProps({ closeOnEscape: false });
  await userEvent.click(page.get("target"));
  await page.opens();
  expect(await isOpenAfterBack()).toBe(true);
});

test("the size middleware keeps the dropdown as wide and as high as the room it has", async () => {
  using page = basic({ ...atOnce, defaultOpened: true, middlewares: { size: true } });
  await page.opens();
  await expect.poll(() => page.get("dropdown").style.maxWidth).toMatch(/^\d+(\.\d+)?px$/);
  expect(page.get("dropdown").style.maxHeight).toMatch(/^\d+(\.\d+)?px$/);
});
