import { createSignal, flush, Show } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { PopoverProps } from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { basic, library, shown } from "#/tests/popover-pages.tsx";

const { Modal, Popover } = library;

function raisedErrors() {
  const errors: unknown[] = [];
  const failed = (event: ErrorEvent) => void errors.push(event.error);
  window.addEventListener("error", failed);
  onTestFinished(() => window.removeEventListener("error", failed));
  return errors;
}

function inAModal(given: Partial<PopoverProps> = { defaultOpened: true }, hasADropdown = true) {
  const [props, setProps] = createSignal<Partial<PopoverProps>>({ withOverlay: true, ...given });
  const page = shown(() => (
    <Modal label="Modal" onClose={() => undefined} opened>
      <Popover overlayProps={{ "data-testid": "overlay" }} {...props()}>
        <Popover.Target>
          <button type="button">Target</button>
        </Popover.Target>
        <Show when={hasADropdown}>
          <Popover.Dropdown data-testid="dropdown">
            <div data-testid="box" style={{ height: "60px", overflow: "auto" }}>
              <input aria-label="First" autofocus data-testid="first" />
              <div style={{ height: "300px" }} />
              <input aria-label="Second" data-testid="second" />
            </div>
          </Popover.Dropdown>
        </Show>
      </Popover>
    </Modal>
  ));
  const isRaised = (name: string) => page.find(name)?.matches(":popover-open") === true;
  return {
    ...page,
    isRaised,
    raises: (name: string) => expect.poll(() => isRaised(name)).toBe(true),
    setProps: (next: Partial<PopoverProps>) => {
      setProps((held) => ({ ...held, ...next }));
      flush();
    },
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

test("the overlay of a Popover outside a Modal is in the portal, under what the page puts over it", async () => {
  using page = basic({
    defaultOpened: true,
    withOverlay: true,
    overlayProps: { "data-testid": "overlay" },
  });
  await page.opens();
  await atRest();
  const overlay = page.get("overlay");
  expect(overlay.closest("[data-portal]")).not.toBe(null);
  page.host.style.cssText = "position: fixed; inset: 0; z-index: 250";
  expect(document.elementFromPoint(5, 400)).toBe(page.host);
});

test("the overlay has the class of its part, and no attribute for what only the library reads", async () => {
  using page = inAModal();
  await page.raises("overlay");
  const overlay = page.get("overlay");
  expect([...overlay.classList]).toContain("osechi-PopoverOverlay-root");
  expect(overlay.getAttributeNames().toSorted()).toEqual([
    "class",
    "data-fixed",
    "data-testid",
    "popover",
    "style",
  ]);
});

test("a press in the dropdown leaves the overlay over the Modal", async () => {
  using page = inAModal();
  await page.raises("overlay");
  await page.raises("dropdown");
  await userEvent.click(page.get("first"));
  await atRest();
  expect(page.isRaised("overlay")).toBe(true);
  expect(document.elementFromPoint(5, 5)).toBe(page.get("overlay"));
});

test("an overlay that comes while the dropdown is open leaves the focus and the scroll of the dropdown", async () => {
  using page = inAModal({ defaultOpened: true, withOverlay: false });
  await page.raises("dropdown");
  page.get("second").focus({ preventScroll: true });
  page.setProps({ withOverlay: true });
  await page.raises("overlay");
  expect(document.activeElement).toBe(page.get("second"));
  expect(page.get("box").scrollTop).toBe(0);
});

test.for([
  {
    place: "an iframe",
    within: () => <iframe data-testid="beside" title="Beside" />,
    insideOf: (beside: HTMLElement) =>
      (beside as HTMLIFrameElement).contentDocument?.body as HTMLElement,
  },
  {
    place: "the shadow root of an element that takes focus",
    within: () => <div data-testid="beside" tabindex="-1" />,
    insideOf: (beside: HTMLElement) => beside.attachShadow({ mode: "open" }),
  },
])(
  "an overlay that comes while the dropdown is open leaves the caret in a field of $place beside it",
  async ({ within, insideOf }) => {
    const [props, setProps] = createSignal({ opened: false, withOverlay: false });
    using page = shown(() => (
      <Modal label="Modal" onClose={() => undefined} opened>
        <Popover overlayProps={{ "data-testid": "overlay" }} {...props()}>
          <Popover.Target>
            <button type="button">Target</button>
          </Popover.Target>
          <Popover.Dropdown data-testid="dropdown">Names</Popover.Dropdown>
        </Popover>
        {within()}
      </Modal>
    ));
    const raises = (name: string) =>
      expect.poll(() => page.find(name)?.matches(":popover-open")).toBe(true);
    await atRest();
    const beside = page.get("beside");
    const inside = insideOf(beside);
    const field = inside.appendChild(inside.ownerDocument.createElement("input"));
    const root = field.getRootNode() as Document | ShadowRoot;
    field.focus();
    await atRest();
    setProps({ opened: true, withOverlay: false });
    await raises("dropdown");
    await atRest();
    expect([document.activeElement, root.activeElement], "before").toEqual([beside, field]);
    setProps({ opened: true, withOverlay: true });
    await raises("overlay");
    await atRest();
    expect(document.activeElement).toBe(beside);
    expect(root.activeElement).toBe(field);
  },
);

test("the overlay of a Popover with no dropdown raises no error", async () => {
  const errors = raisedErrors();
  using page = inAModal({ defaultOpened: true }, false);
  await page.raises("overlay");
  await atRest();
  expect(errors).toEqual([]);
});

test("a Popover that leaves the page as its overlay comes raises no error", async () => {
  const errors = raisedErrors();
  const page = inAModal({ opened: false });
  let came = false;
  page.setProps({
    opened: true,
    overlayProps: {
      ref: () =>
        queueMicrotask(() => {
          came = true;
          page[Symbol.dispose]();
        }),
    },
  });
  await expect.poll(() => came).toBe(true);
  await atRest();
  expect(errors).toEqual([]);
});

test("the class that a Popover gives its overlay part is on the overlay, and unstyled takes the look from the overlay too", async () => {
  const given = {
    defaultOpened: true,
    withOverlay: true,
    classes: { overlay: "given" },
    overlayProps: { "data-testid": "overlay", children: "Names" },
  };
  const lookOf = (unstyled: boolean) => {
    using page = basic({ ...given, unstyled });
    const overlay = page.get("overlay");
    expect(overlay.textContent).toBe("Names");
    return [overlay.classList.contains("given"), getComputedStyle(overlay).position];
  };
  expect(lookOf(false)).toEqual([true, "fixed"]);
  expect(lookOf(true)).toEqual([true, "static"]);
});
