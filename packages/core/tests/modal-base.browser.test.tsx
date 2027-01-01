import type { JSX } from "@solidjs/web";
import { createSignal, flush, Show } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { ModalRootProps } from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { library, shown } from "#/tests/popover-pages.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { Modal } = library;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  expect(gate.finishDescribed()).toEqual([]);
});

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
  using page = shown(() => (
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
  expect(page.host).not.toBeNull();
  for (let presses = 0; presses < 4; presses += 1) {
    await userEvent.tab();
    expect(dialog().contains(document.activeElement)).toBe(true);
  }
});

test("a Modal whose app keeps it open stays open after a press on its overlay", async () => {
  const asked: string[] = [];
  using _ = open(() => "Body", { onClose: () => asked.push("close") });
  await atRest();
  const overlay = document.querySelector(".osechi-Modal-overlay, .osechi-ModalRoot-overlay");
  await userEvent.click(overlay ?? document.body, { position: { x: 2, y: 2 } });
  await atRest();
  expect(asked).toEqual(["close"]);
  expect(dialog().checkVisibility()).toBe(true);
});

test("the overlay of a Modal with a stackId and no Modal.Stack takes the time it takes alone", async () => {
  const timingOf = async (stackId?: string) => {
    using _ = open(() => "Body", { stackId });
    await atRest();
    const before = dialog().closest("[data-osechi-shared-portal-node]") ?? document;
    return [...before.querySelectorAll<HTMLElement>("[class*=overlay]")].map(
      ({ style }) => style.cssText,
    );
  };
  const alone = await timingOf();
  expect(alone).toHaveLength(1);
  expect(await timingOf("loose")).toEqual(alone);
});
