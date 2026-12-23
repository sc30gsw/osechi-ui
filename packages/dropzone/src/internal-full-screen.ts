import { createEffect, createSignal } from "solid-js";
import { type DragSignal, type DragTargets, targetsAfter } from "#/src/internal-drag-targets.ts";
import { carriesFiles } from "#/src/internal-read-files.ts";

export function createFilesOverPage(active: () => boolean): () => boolean {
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
    document.addEventListener("dragenter", enter);
    document.addEventListener("dragleave", leave);
    document.addEventListener("drop", end);
    return () => {
      document.removeEventListener("dragenter", enter);
      document.removeEventListener("dragleave", leave);
      document.removeEventListener("drop", end);
    };
  });
  return () => active() && targets().length > 0;
}
