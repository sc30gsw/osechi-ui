import {
  createDrag,
  createElementSize,
  createViewportSize,
  createWindowEvent,
} from "@osechi/primitives";
import type { JSX } from "@solidjs/web";
import { createUniqueId, onCleanup, Show, untrack } from "solid-js";
import type { AppShellContextValue } from "#/src/app-shell-context.ts";
import type { AppShellSectionName, ResizeSignal } from "#/src/app-shell-resize-states.ts";
import { scaleToken } from "#/src/scale.ts";
import { pixelsPerRem } from "#/src/style-prop-table.ts";
import { textId } from "#/src/text-id.ts";

const placed = {
  navbar: { across: true, grows: 1, label: "Resize navbar" },
  aside: { across: true, grows: -1, label: "Resize aside" },
  header: { across: false, grows: 1, label: "Resize header" },
  footer: { across: false, grows: -1, label: "Resize footer" },
} as const;

const keySteps: Readonly<Record<string, readonly [right: number, down: number]>> = {
  ArrowRight: [1, 0],
  ArrowLeft: [-1, 0],
  ArrowDown: [0, 1],
  ArrowUp: [0, -1],
};
const step = 10;
const shiftStep = 50;

function pixelsPerUnit(element: Element): number {
  const root = getComputedStyle(document.documentElement);
  const scale = Number.parseFloat(getComputedStyle(element).getPropertyValue(scaleToken));
  return (Number.parseFloat(root.fontSize) / pixelsPerRem) * (scale || 1);
}

export type SectionHandle = {
  readonly id: () => string | undefined;
  readonly ref: (section: HTMLElement) => void;
  readonly element: () => JSX.Element;
};

export function createSectionHandle(
  shell: AppShellContextValue,
  section: AppShellSectionName,
  givenId: () => unknown,
): SectionHandle {
  const { across, grows, label } = placed[section];
  const ownId = createUniqueId();
  const options = () => shell.board()?.given(section);
  const isResizable = () => shell.board()?.given(section) !== undefined;
  const id = () => textId(givenId()) ?? (isResizable() ? ownId : undefined);
  const viewport = createViewportSize();
  const box = createElementSize<HTMLElement>({ box: "border-box" });
  const held: { section?: HTMLElement; from?: number; stop?: () => void } = {};

  const measured = (element: HTMLElement) => {
    const { width, height } = element.getBoundingClientRect();
    const covered = getComputedStyle(element).getPropertyValue("--app-shell-covered");
    const pixels = across ? width : height - (Number.parseFloat(covered) || 0);
    return pixels / pixelsPerUnit(element);
  };
  const hasBox = () => box.width() + box.height() > 0;
  const room = () => {
    const pixels = across ? viewport.width() : viewport.height();
    return hasBox() && held.section ? pixels / pixelsPerUnit(held.section) : pixels;
  };
  const send = (signal: ResizeSignal) => shell.board()?.send(section, signal, room());
  const toward = ([right, down]: readonly [number, number], element: Element) => {
    if (!across) return down * grows;
    return right * grows * (getComputedStyle(element).direction === "rtl" ? -1 : 1);
  };
  const end = (name: "release" | "cancel") => {
    held.from = undefined;
    held.stop = undefined;
    send({ name });
  };

  const drag = createDrag<HTMLElement>(({ canceled, cancel, first, last, movement }) => {
    const element = held.section;
    if (element === undefined) return;
    if (first) {
      held.from = measured(element);
      held.stop = cancel;
      send({ name: "press", from: held.from });
    }
    if (held.from === undefined) return;
    if (!first && !last) {
      const moved = toward(movement, element) / pixelsPerUnit(element);
      send({ name: "drag", to: held.from + moved });
    }
    if (last) end(canceled ? "cancel" : "release");
  });
  const abandon = () => {
    held.stop?.();
    end("cancel");
  };
  createWindowEvent(
    "keydown",
    (event) => {
      if (event.key !== "Escape" || held.from === undefined) return;
      event.preventDefault();
      abandon();
    },
    { capture: true },
  );
  onCleanup(() => {
    if (held.from !== undefined) queueMicrotask(() => end("cancel"));
  });

  const keepPointer = (event: PointerEvent & { currentTarget: Element }) => {
    if (event.isTrusted) event.currentTarget.setPointerCapture(event.pointerId);
  };
  const pressKey = (event: KeyboardEvent) => {
    const element = held.section;
    if (element === undefined || event.ctrlKey || event.altKey || event.metaKey) return;
    const { min = 0, max = room() } = options() ?? {};
    const from = shell.board()?.shown(section) ?? measured(element);
    const direction = toward(keySteps[event.key] ?? [0, 0], element);
    const ends: Readonly<Record<string, number>> = { Home: min, End: max };
    const to = ends[event.key] ?? from + direction * (event.shiftKey ? shiftStep : step);
    if (direction === 0 && ends[event.key] === undefined) return;
    event.preventDefault();
    send({ name: "key", from, to });
  };

  const now = () => {
    const shown = shell.board()?.shown(section);
    if (shown !== undefined) return Math.round(room() > 0 ? Math.min(shown, room()) : shown);
    return hasBox() && held.section ? Math.round(measured(held.section)) : undefined;
  };
  const most = () => {
    const max = options()?.max;
    if (room() === 0) return max;
    return Math.round(Math.min(max ?? room(), room()));
  };

  const handle = () => (
    <Show when={isResizable()}>
      <div
        {...shell.handle()}
        ref={drag.ref}
        role="separator"
        tabindex={0}
        aria-label={options()?.label ?? label}
        aria-controls={id()}
        aria-orientation={across ? "vertical" : "horizontal"}
        aria-valuemin={options()?.min ?? 0}
        aria-valuemax={most()}
        aria-valuenow={now()}
        data-section={section}
        data-orientation={across ? "vertical" : "horizontal"}
        data-active={drag.active() ? "" : undefined}
        onPointerDown={keepPointer}
        onKeyDown={pressKey}
        onDblClick={() => send({ name: "reset" })}
      />
    </Show>
  );
  return {
    id,
    ref: (element) => {
      held.section = element;
      untrack(() => box.ref(element));
    },
    element: handle,
  };
}
