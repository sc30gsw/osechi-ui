import { createEffect, createMemo, createSignal } from "solid-js";
import { type DragSignal, type DragTargets, targetsAfter } from "#/src/internal-drag-targets.ts";
import { carriesFiles } from "#/src/internal-read-files.ts";

export function createFilesOverPage(given: () => boolean): () => boolean {
  const active = createMemo(given);
  const [targets, setTargets] = createSignal<DragTargets<EventTarget>>(() => {
    active();
    return [];
  });
  const advance = (signal: DragSignal<EventTarget>) => {
    setTargets((held) => targetsAfter(held, signal));
  };
  const enter = (event: DragEvent) => {
    if (carriesFiles(event)) advance({ type: "entered", target: event.target ?? document });
  };
  const leave = (event: DragEvent) => {
    advance({
      type: "left",
      target: event.target ?? document,
      isInside: (target) => document.contains(target as Node),
    });
  };
  const end = () => advance({ type: "ended" });

  createEffect(active, (listens) => {
    if (!listens) return;
    document.addEventListener("dragenter", enter, true);
    document.addEventListener("dragleave", leave, true);
    document.addEventListener("drop", end, true);
    return () => {
      document.removeEventListener("dragenter", enter, true);
      document.removeEventListener("dragleave", leave, true);
      document.removeEventListener("drop", end, true);
    };
  });
  return () => active() && targets().length > 0;
}
