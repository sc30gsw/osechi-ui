import {
  createDrag,
  createElementSize,
  createViewportSize,
  createWindowEvent,
} from "@osechi/primitives";
import type { JSX } from "@solidjs/web";
import { createSignal, createUniqueId, onCleanup, onSettled, Show, untrack } from "solid-js";
import type { AppShellContextValue } from "#/src/app-shell-context.ts";
import type { AppShellSectionName } from "#/src/app-shell-sections.ts";
import type { ResizeBoard } from "#/src/create-app-shell-resize.ts";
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

type GripProps = {
  readonly shell: AppShellContextValue;
  readonly section: AppShellSectionName;
  readonly controls: string | undefined;
  readonly element: () => HTMLElement | undefined;
  readonly extent: number;
};

type Press = {
  readonly board: ResizeBoard;
  readonly from: number;
  readonly stop: () => void;
};

function Grip(props: GripProps) {
  const { shell, section, element } = untrack(() => ({
    shell: props.shell,
    section: props.section,
    element: props.element,
  }));
  const { across, grows, label } = placed[section];
  const options = () => shell.board()?.given(section);
  const viewport = createViewportSize();
  const held: { press?: Press } = {};

  const measured = (of: HTMLElement) => {
    const { width, height } = of.getBoundingClientRect();
    const covered = getComputedStyle(of).getPropertyValue("--app-shell-covered");
    const pixels = across ? width : height - (Number.parseFloat(covered) || 0);
    return pixels / pixelsPerUnit(of);
  };
  const [isPlaced, setPlaced] = createSignal(false);
  onSettled(() => {
    setPlaced(true);
  });
  const box = () => {
    const placed = props.extent > 0 || isPlaced() ? element() : undefined;
    return placed?.getClientRects().length ? placed : undefined;
  };
  const room = () => {
    const pixels = across ? viewport.width() : viewport.height();
    const measurable = box();
    return measurable ? pixels / pixelsPerUnit(measurable) : pixels;
  };
  const toward = ([right, down]: readonly [number, number], of: Element) => {
    if (!across) return down * grows;
    return right * grows * (getComputedStyle(of).direction === "rtl" ? -1 : 1);
  };
  const end = (name: "release" | "cancel") => {
    const { press } = held;
    held.press = undefined;
    press?.board.send(section, { name }, room());
  };

  const drag = createDrag<HTMLElement>(({ canceled, cancel, first, last, movement }) => {
    const of = element();
    const board = held.press?.board ?? shell.board();
    if (of === undefined || board === undefined) return;
    if (first) {
      held.press = { board, from: measured(of), stop: cancel };
      board.send(section, { name: "press", from: held.press.from }, room());
    }
    if (held.press === undefined) return;
    if (!first && !last) {
      const to = held.press.from + toward(movement, of) / pixelsPerUnit(of);
      board.send(section, { name: "drag", to }, room());
    }
    if (last) end(canceled ? "cancel" : "release");
  });
  createWindowEvent(
    "keydown",
    (event) => {
      if (event.key !== "Escape" || held.press === undefined) return;
      event.preventDefault();
      held.press.stop();
      end("cancel");
    },
    { capture: true },
  );
  onCleanup(() => {
    const { press } = held;
    if (press === undefined) return;
    queueMicrotask(() => press.board.send(section, { name: "drop" }, Number.POSITIVE_INFINITY));
  });

  const keepPointer = (event: PointerEvent & { currentTarget: Element }) => {
    if (event.isTrusted) event.currentTarget.setPointerCapture(event.pointerId);
  };
  const shown = () => {
    const size = shell.board()?.shown(section);
    return size !== undefined && room() > 0 ? Math.min(size, room()) : size;
  };
  const pressKey = (event: KeyboardEvent) => {
    const of = element();
    if (of === undefined || event.ctrlKey || event.altKey || event.metaKey) return;
    const { min = 0, max = room() } = options() ?? {};
    const from = shown() ?? measured(of);
    const direction = toward(keySteps[event.key] ?? [0, 0], of);
    const ends: Readonly<Record<string, number>> = { Home: min, End: max };
    const to = ends[event.key] ?? from + direction * (event.shiftKey ? shiftStep : step);
    if (direction === 0 && ends[event.key] === undefined) return;
    event.preventDefault();
    shell.board()?.send(section, { name: "key", from, to }, room());
  };
  const reset = () => shell.board()?.send(section, { name: "reset" }, room());

  const most = () => {
    const max = options()?.max;
    if (room() === 0) return max;
    return Math.round(Math.min(max ?? room(), room()));
  };
  const withinMost = (size: number) => Math.min(size, most() ?? size);
  const least = () => withinMost(options()?.min ?? 0);
  const now = () => {
    const measurable = box();
    const size = shown() ?? (measurable && measured(measurable));
    return size === undefined ? undefined : Math.max(least(), withinMost(Math.round(size)));
  };

  const handle = shell.part("resizeHandle");
  return (
    <div
      {...handle}
      ref={drag.ref}
      role="separator"
      tabindex={0}
      aria-label={options()?.label ?? label}
      aria-controls={props.controls}
      aria-orientation={across ? "vertical" : "horizontal"}
      aria-valuemin={least()}
      aria-valuemax={most()}
      aria-valuenow={now()}
      data-section={section}
      data-orientation={across ? "vertical" : "horizontal"}
      data-active={shell.board()?.isDragged(section) ? "" : undefined}
      onPointerDown={keepPointer}
      onKeyDown={pressKey}
      onDblClick={reset}
    />
  );
}

export function createSectionHandle(
  shell: AppShellContextValue,
  section: AppShellSectionName,
  givenId: () => unknown,
): SectionHandle {
  const ownId = createUniqueId();
  const isResizable = () => shell.board()?.given(section) !== undefined;
  const id = () => textId(givenId()) ?? (isResizable() ? ownId : undefined);
  const box = createElementSize<HTMLElement>({ box: "border-box" });
  const held: { section?: HTMLElement } = {};
  return {
    id,
    ref: (element) => {
      held.section = element;
      untrack(() => box.ref(element));
    },
    element: () => (
      <Show when={isResizable()}>
        <Grip
          shell={shell}
          section={section}
          controls={id()}
          element={() => held.section}
          extent={box.width() + box.height()}
        />
      </Show>
    ),
  };
}
