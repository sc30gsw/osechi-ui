import { onTestFinished, vi } from "vite-plus/test";
import { OsechiProvider } from "@osechi/core";
import { flush } from "solid-js";
import type { UndoButtonProps } from "#/src/UndoButton.tsx";
import { drawn } from "#/tests/support/drawn.ts";

export const { UndoButton } = await import("#/dist/UndoButton.jsx");

export function clockByHand(): (ms: number) => void {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date", "performance"] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  return (ms) => {
    vi.advanceTimersByTime(ms);
    flush();
  };
}

export async function itsFlushesRan(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  flush();
}

export function undoButton(
  given: Partial<UndoButtonProps> = {},
  themed: Partial<UndoButtonProps> = {},
) {
  const calls: string[] = [];
  const { host, the, dispose } = drawn(() => (
    <OsechiProvider theme={{ components: { UndoButton: { defaultProps: themed } } }}>
      <UndoButton
        onAct={() => calls.push("act")}
        onUndo={() => calls.push("undo")}
        onSettle={() => calls.push("settle")}
        undoLabel="Undo"
        {...given}
      >
        {given.children ?? "Archive"}
      </UndoButton>
    </OsechiProvider>
  ));
  const button = the("button");
  const pointer = async (type: string) => {
    button.dispatchEvent(new PointerEvent(type, { pointerType: "mouse" }));
    await itsFlushesRan();
  };
  return {
    button,
    host,
    calls,
    dispose,
    press: async () => {
      button.click();
      await itsFlushesRan();
    },
    pointerComes: () => pointer("pointerenter"),
    pointerLeaves: () => pointer("pointerleave"),
    focusComes: async () => {
      button.focus({ focusVisible: true });
      await itsFlushesRan();
    },
    focusLeaves: async () => {
      button.blur();
      await itsFlushesRan();
    },
    phase: () => button.dataset.phase,
    label: () =>
      [...button.querySelectorAll<HTMLElement>("[data-label]:not([aria-hidden])")]
        .map((label) => label.firstChild?.textContent)
        .join(" and "),
    seconds: () => button.querySelector(".osechi-UndoButton-seconds")?.textContent,
    ringShows: () =>
      button.querySelector(".osechi-UndoButton-arc")?.getAnimations()[0]?.currentTime,
    isCounting: () => button.querySelector("[data-running]") !== null,
  };
}

export async function pageVisibility(state: DocumentVisibilityState): Promise<void> {
  const spy = vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
  onTestFinished(() => spy.mockRestore());
  document.dispatchEvent(new Event("visibilitychange", { bubbles: true }));
  await itsFlushesRan();
}

export async function builtStylesheetLoaded(): Promise<void> {
  const stylesheet = document.createElement("link");
  stylesheet.rel = "stylesheet";
  stylesheet.href = new URL("../../dist/styles.css", import.meta.url).href;
  onTestFinished(() => stylesheet.remove());
  await new Promise((loaded, failed) => {
    stylesheet.addEventListener("load", loaded);
    stylesheet.addEventListener("error", failed);
    document.head.append(stylesheet);
  });
}
