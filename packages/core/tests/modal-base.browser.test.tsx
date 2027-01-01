import type { JSX } from "@solidjs/web";
import { createSignal, flush, Show } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { ModalRootProps } from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { found } from "#/tests/option-field-page.tsx";
import { library, refusesDiagnosticsInEveryTest, shown } from "#/tests/popover-pages.tsx";

const { Modal } = library;

refusesDiagnosticsInEveryTest();

function open(children: () => JSX.Element, given: Partial<ModalRootProps> = {}) {
  return shown(() => (
    <Modal.Root opened onClose={() => undefined} {...given}>
      <Modal.Overlay />
      <Modal.Content>{children()}</Modal.Content>
    </Modal.Root>
  ));
}

const dialog = () => document.querySelector<HTMLElement>("[role=dialog]") as HTMLElement;
const namedBy = () => document.getElementById(dialog().getAttribute("aria-labelledby") ?? "");

test("the first Modal.Title names the dialog, and the next one does once it goes", async () => {
  const [first, setFirst] = createSignal(true);
  using _ = open(() => (
    <>
      <Show when={first()}>
        <Modal.Title>First</Modal.Title>
      </Show>
      <Modal.Title>Second</Modal.Title>
    </>
  ));
  await atRest();
  expect(namedBy()?.textContent).toBe("First");
  const ids = [...dialog().querySelectorAll("h2")].map(({ id }) => id);
  expect(ids).toHaveLength(2);
  expect(new Set(ids).size).toBe(2);
  setFirst(false);
  flush();
  expect(namedBy()?.textContent).toBe("Second");
});

test("a Modal that leaves the page to scroll keeps the focus inside it", async () => {
  using _ = shown(() => (
    <>
      <button type="button">Before</button>
      <Modal.Root opened lockScroll={false} onClose={() => undefined}>
        <Modal.Content aria-label="Dialog">
          <button type="button">One</button>
          <button type="button">Two</button>
        </Modal.Content>
      </Modal.Root>
      <button type="button">After</button>
    </>
  ));
  await atRest();
  for (let presses = 0; presses < 4; presses += 1) {
    await userEvent.tab();
    expect(dialog().contains(document.activeElement)).toBe(true);
  }
});

test("a Modal whose app keeps it open stays open after a press on its overlay", async () => {
  const asked: string[] = [];
  using _ = open(() => "Body", { onClose: () => asked.push("close") });
  await atRest();
  await userEvent.click(found(document.querySelector("[data-slot=dialog-backdrop]")), {
    position: { x: 2, y: 2 },
  });
  await atRest();
  expect(asked).toEqual(["close"]);
  expect(dialog().checkVisibility()).toBe(true);
});

test("the overlay of a Modal with a stackId and no Modal.Stack takes the time it takes alone", async () => {
  const timingOf = async (stackId?: string) => {
    using _ = open(() => "Body", { stackId });
    await atRest();
    const portal = found(dialog().closest("[data-osechi-shared-portal-node]"));
    return [...portal.querySelectorAll<HTMLElement>("[class*=overlay]")].map(
      ({ style }) => style.cssText,
    );
  };
  const alone = await timingOf();
  expect(alone).toHaveLength(1);
  expect(await timingOf("loose")).toEqual(alone);
});
