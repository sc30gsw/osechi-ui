import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { atRest } from "#/tests/moments.ts";
import { library, shown } from "#/tests/popover-pages.tsx";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { Button, Drawer, Modal, ScrollArea, TextInput } = library;

await linkLibraryStylesheets();

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  expect(gate.finishDescribed()).toEqual([]);
});

function one(selector: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(selector);
  if (element === null) throw new Error(`the page has no ${selector}.`);
  return element;
}

const box = (selector: string) => one(selector).getBoundingClientRect();

const pageIsLocked = () =>
  [document.documentElement, document.body].some((node) =>
    ["hidden", "clip"].includes(getComputedStyle(node).overflowY),
  );

test("a page that turns narrower and wider than fullScreenBelow fills and frees the open Modal, which keeps its field, its focus, its text and the scroll lock", async () => {
  const found = { width: window.innerWidth, height: window.innerHeight };
  try {
    await page.viewport(500, 700);
    shown(() => (
      <Modal.Root opened onClose={() => undefined} fullScreenBelow={600}>
        <Modal.Content aria-label="Modal">
          <Modal.Header>Title</Modal.Header>
          <Modal.Body>
            <TextInput aria-label="Name" />
          </Modal.Body>
          <Modal.Footer>Footer</Modal.Footer>
        </Modal.Content>
      </Modal.Root>
    ));
    await atRest();
    const field = one("input") as HTMLInputElement;
    await userEvent.type(field, "abc");
    await expect.poll(() => box("[role=dialog]").height).toBe(700);
    expect(box("footer").bottom, "the footer's end").toBeCloseTo(700, 0);

    for (const [width, fills] of [
      [800, false],
      [500, true],
    ] as const) {
      await page.viewport(width, 700);
      await expect.poll(() => box("[role=dialog]").width === width).toBe(fills);
      await atRest();
      expect(one("input") === field, "the same field").toBe(true);
      expect(document.activeElement === field, "the field has the focus").toBe(true);
      expect(field.value).toBe("abc");
      expect(pageIsLocked(), "the page is locked").toBe(true);
    }
  } finally {
    await page.viewport(found.width, found.height);
  }
});

test.each([
  { padding: undefined, room: 4 },
  { padding: "2px", room: 1 },
])(
  "with a padding of $padding the footer of a Modal leaves $room px for the focus ring of the last field",
  async ({ padding, room }) => {
    shown(() => (
      <Modal.Root opened onClose={() => undefined} padding={padding}>
        <Modal.Content aria-label="Modal">
          <Modal.Body>
            <TextInput aria-label="Name" />
          </Modal.Body>
          <Modal.Footer>Footer</Modal.Footer>
        </Modal.Content>
      </Modal.Root>
    ));
    await atRest();
    expect(box("footer").top - box("input").bottom).toBeCloseTo(room, 1);
  },
);

test.each([true, false])(
  "in a Modal's own scroll area the header and the footer stay in view while the body scrolls: %s",
  async (sticky) => {
    shown(() => (
      <Modal.Root
        opened
        onClose={() => undefined}
        scrollAreaComponent={ScrollArea.Autosize}
        stickyHeader={sticky}
        stickyFooter={sticky}
      >
        <Modal.Content aria-label="Modal">
          <Modal.Header>Title</Modal.Header>
          <Modal.Body>
            <div style={{ height: "3000px" }} />
          </Modal.Body>
          <Modal.Footer>Footer</Modal.Footer>
        </Modal.Content>
      </Modal.Root>
    ));
    await atRest();
    const viewport = one("[role=dialog] [class*=viewport]");
    viewport.scrollTop = 200;
    await atRest();
    expect(viewport.scrollTop).toBe(200);
    const content = box("[role=dialog]");
    expect(box("header").top >= content.top - 1, "the header").toBe(sticky);
    expect(box("footer").bottom <= content.bottom + 1, "the footer").toBe(sticky);
  },
);

const tall = { "box-sizing": "border-box", height: "1500px" } as const;

test.each([
  { name: "a full-screen header and body", styles: { header: tall, body: tall }, fullScreen: true },
  { name: "a content", styles: { content: { "min-height": "400px" } }, fullScreen: false },
])(
  "$name of a Modal keeps the height an app gives it, and the footer is at the end",
  async (given) => {
    const { fullScreen, styles } = given;
    shown(() => (
      <Modal.Root opened onClose={() => undefined} fullScreen={fullScreen} styles={styles}>
        <Modal.Content aria-label="Modal">
          <Modal.Header>Title</Modal.Header>
          <Modal.Body>Body</Modal.Body>
          <Modal.Footer>Footer</Modal.Footer>
        </Modal.Content>
      </Modal.Root>
    ));
    await atRest();
    if (fullScreen) {
      expect(box("header").height, "the header").toBeCloseTo(1500, 0);
      expect(box("header + *").height, "the body").toBeCloseTo(1500, 0);
    } else {
      expect(box("[role=dialog]").height, "the content").toBeCloseTo(400, 0);
      expect(box("footer").bottom, "the footer").toBeCloseTo(box("[role=dialog]").bottom, 0);
    }
  },
);

const fields = () =>
  Array.from({ length: 20 }, (_, at) => <TextInput aria-label={`Field ${at}`} />);

const threeRows = () => [0, 1, 2].map((row) => <Button fullWidth>{`Choice ${row}`}</Button>);

test.each([
  {
    name: "a Modal",
    dialog: () => (
      <Modal label="Title" opened onClose={() => undefined}>
        {fields()}
        <Modal.Footer>
          <Button>Save</Button>
        </Modal.Footer>
      </Modal>
    ),
  },
  {
    name: "a Modal with a tall header and footer",
    dialog: () => (
      <Modal.Root opened onClose={() => undefined} styles={{ header: { height: "120px" } }}>
        <Modal.Content aria-label="Modal">
          <Modal.Header>
            <Modal.CloseButton aria-label="Close" />
          </Modal.Header>
          <Modal.Body>{fields()}</Modal.Body>
          <Modal.Footer style={{ "flex-direction": "column" }}>{threeRows()}</Modal.Footer>
        </Modal.Content>
      </Modal.Root>
    ),
  },
  {
    name: "a Modal with a scroll area",
    dialog: () => (
      <Modal.Root
        opened
        onClose={() => undefined}
        scrollAreaComponent={ScrollArea.Autosize}
        transitionProps={{ duration: 0 }}
      >
        <Modal.Content aria-label="Modal">
          <Modal.Header>
            <Modal.CloseButton aria-label="Close" />
          </Modal.Header>
          <Modal.Body>{fields()}</Modal.Body>
          <Modal.Footer>
            <Button>Save</Button>
          </Modal.Footer>
        </Modal.Content>
      </Modal.Root>
    ),
  },
  {
    name: "a Drawer",
    dialog: () => (
      <Drawer.Root opened onClose={() => undefined}>
        <Drawer.Content aria-label="Drawer">
          <Drawer.Header>
            <Drawer.CloseButton aria-label="Close" />
          </Drawer.Header>
          <Drawer.Body>{fields()}</Drawer.Body>
          <Drawer.Footer>
            <Button>Save</Button>
          </Drawer.Footer>
        </Drawer.Content>
      </Drawer.Root>
    ),
  },
])("a field of $name that Tab reaches stands clear of its header and footer", async (given) => {
  shown(given.dialog);
  await atRest();
  const isClear = (field: Element) => {
    const { top, bottom } = field.getBoundingClientRect();
    return top >= box("header").bottom - 1 && bottom <= box("footer").top + 1;
  };
  for (const key of ["{Tab}", "{Shift>}{Tab}{/Shift}"]) {
    const reached = new Set<Element>();
    for (let press = 0; press < 26; press += 1) {
      await userEvent.keyboard(key);
      const field = document.activeElement;
      if (!(field instanceof HTMLInputElement)) continue;
      reached.add(field);
      await expect.poll(() => [field.ariaLabel, isClear(field)]).toEqual([field.ariaLabel, true]);
    }
    expect(reached.size).toBe(20);
  }
});

test("the text of a Modal stays where it is when Tab reaches a button of the footer", async () => {
  shown(() => (
    <Modal label="Terms" opened onClose={() => undefined}>
      {Array.from({ length: 80 }, () => (
        <p>Terms</p>
      ))}
      <Modal.Footer>
        <Button>Decline</Button>
        <Button>Accept</Button>
      </Modal.Footer>
    </Modal>
  ));
  await atRest();
  one("[role=dialog]").scrollTop = 1000;
  for (const name of ["Decline", "Accept"]) {
    while (document.activeElement?.textContent !== name) await userEvent.keyboard("{Tab}");
    await atRest();
    expect(one("[role=dialog]").scrollTop, name).toBeCloseTo(1000, 0);
  }
});

test.each([
  {
    name: "an editor that takes Tab for itself",
    children: () => (
      <textarea
        aria-label="Code"
        ref={(editor) => {
          queueMicrotask(() => editor.focus({ preventScroll: true }));
        }}
        style={{ height: "3000px" }}
        onKeyDown={(event) => {
          if (event.key === "Tab") event.preventDefault();
        }}
      />
    ),
  },
  {
    name: "no control",
    children: () => Array.from({ length: 80 }, () => <p>Terms</p>),
  },
])("Tab leaves the text of a Modal with $name where it is", async (given) => {
  shown(() => (
    <Modal label="Terms" opened onClose={() => undefined} withCloseButton={false}>
      {given.children()}
    </Modal>
  ));
  await atRest();
  one("[role=dialog]").scrollTop = 1000;
  for (let press = 0; press < 3; press += 1) await userEvent.keyboard("{Tab}");
  await atRest();
  expect(one("[role=dialog]").scrollTop).toBeCloseTo(1000, 0);
});
