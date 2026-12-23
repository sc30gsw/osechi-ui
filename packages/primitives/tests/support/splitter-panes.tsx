import { render } from "@solidjs/web";
import { createSignal, For, onCleanup } from "solid-js";
import { onTestFinished } from "vite-plus/test";
import {
  createSplitter,
  type SplitterOptions,
  type SplitterPanel,
  type SplitterReturn,
} from "#/src/index.ts";
import { flush, mount } from "#/tests/support/browser-harness.ts";
import { attached } from "#/tests/support/dom.ts";

const containerSize = 1000;

export const halves: readonly SplitterPanel[] = [{ defaultSize: 50 }, { defaultSize: 50 }];

type Rendered = {
  splitter: SplitterReturn<HTMLElement>;
  container: HTMLElement;
  handle: (index?: number) => HTMLElement;
  value: (index?: number) => string | null;
  removeHandles: () => void;
};

/** A splitter 1000 px long with one 10 px handle over each edge between two panes. */
export function renderedSplitter(
  options: SplitterOptions,
  disabled: () => boolean = () => false,
): Rendered {
  const host = attached(document.createElement("div"));
  const [spreads, setSpreads] = createSignal(true, { ownedWrite: true });
  const splitter = mount(() => {
    onCleanup(() => setSpreads(false));
    return createSplitter(options);
  });
  const handles = () => (spreads() ? splitter.sizes().slice(1).keys().toArray() : []);
  onTestFinished(
    render(
      () => (
        <div
          ref={splitter.ref}
          style={{
            width: `${containerSize}px`,
            height: `${containerSize}px`,
            position: "relative",
          }}
        >
          <For each={handles()}>
            {(index) => (
              <div
                aria-label={`handle ${index}`}
                style={{
                  position: "absolute",
                  left: `${index * 50}px`,
                  width: "10px",
                  height: "50px",
                }}
                {...splitter.getHandleProps({ index, disabled: index === 0 && disabled() })}
              />
            )}
          </For>
        </div>
      ),
      host,
    ),
  );
  const container = host.firstElementChild;
  if (!(container instanceof HTMLElement)) throw new Error("the splitter did not render");
  const handle = (index = 0): HTMLElement => {
    const element = container.querySelector(`[data-index="${index}"]`);
    if (!(element instanceof HTMLElement)) throw new Error(`no handle ${index} is rendered`);
    return element;
  };
  return {
    splitter,
    container,
    handle,
    value: (index) => handle(index).getAttribute("aria-valuenow"),
    removeHandles: () => setSpreads(false),
  };
}

export function key(target: Element, name: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent("keydown", {
    key: name,
    bubbles: true,
    cancelable: true,
    ...init,
  });
  target.dispatchEvent(event);
  return event;
}

export function pointerAt(
  type: string,
  target: EventTarget,
  position: number,
  init: PointerEventInit = {},
): void {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      composed: true,
      pointerId: 1,
      clientX: position,
      ...init,
    }),
  );
}

export function logged(options: SplitterOptions, disabled?: () => boolean) {
  const calls: unknown[][] = [];
  const rendered = renderedSplitter(
    {
      onSizeChange: (sizes) => calls.push(["sizes", ...sizes]),
      onResizeStart: (index) => calls.push(["start", index]),
      onResizeEnd: (index, sizes) => calls.push(["end", index, ...sizes]),
      onCollapseChange: (index, collapsed) => calls.push(["collapsed", index, collapsed]),
      ...options,
    },
    disabled,
  );
  return { ...rendered, calls };
}

export function pressed(target: Element, name: string, init?: KeyboardEventInit): boolean {
  const event = key(target, name, init);
  flush();
  return event.defaultPrevented;
}
