import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { atRest } from "#/tests/moments.ts";
import { library, shown } from "#/tests/popover-pages.tsx";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { Modal, ScrollArea, TextInput } = library;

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

test("a kept Modal with fullScreen is not drawn while it is closed", async () => {
  shown(() => (
    <Modal label="Modal" opened={false} onClose={() => undefined} keepMounted fullScreen>
      <p data-testid="kept">Body</p>
    </Modal>
  ));
  await atRest();
  expect(one("[data-testid=kept]").checkVisibility()).toBe(false);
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
