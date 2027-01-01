import { createSignal, flush, Show } from "solid-js";
import { expect, onTestFinished } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { framesDrawn } from "#/tests/moments.ts";
import { library, type Place, shown } from "#/tests/popover-pages.tsx";

export { library, shown };

const { Tooltip } = library;

type Given = Partial<Library.TooltipProps>;

const button = { width: "100px", height: "40px" } as const;

export function tooltipPage(given: Given = {}, at: Place = { left: 150, top: 200 }) {
  const [props, setProps] = createSignal(given);
  const [version, setVersion] = createSignal(1);
  const page = shown(() => (
    <>
      <button data-testid="before" type="button">
        Before
      </button>
      <div style={{ position: "absolute", left: `${at.left}px`, top: `${at.top}px` }}>
        <Tooltip label="Saves the page" data-testid="tooltip" {...props()}>
          <Show when={version()} keyed>
            {(_version) => (
              <button data-testid="target" style={button} type="button">
                Save
              </button>
            )}
          </Show>
        </Tooltip>
      </div>
      <button data-testid="after" type="button">
        After
      </button>
    </>
  ));
  return {
    ...page,
    setProps: (next: Given) => {
      setProps((held) => ({ ...held, ...next }));
      flush();
    },
    replaceTarget: () => {
      setVersion((held) => held + 1);
      flush();
    },
    ...stateOf(page.find),
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

export function stateOf(find: (name: string) => HTMLElement | null, name = "tooltip") {
  const isOpen = () => find(name)?.matches(":popover-open:not([data-ending-style])") === true;
  return {
    isOpen,
    opens: () => expect.poll(isOpen).toBe(true),
    closes: () => expect.poll(isOpen).toBe(false),
  };
}

export async function pointerRestsAway(): Promise<void> {
  const corner = document.createElement("div");
  Object.assign(corner.style, {
    position: "fixed",
    right: "0",
    bottom: "0",
    width: "4px",
    height: "4px",
  });
  document.body.append(corner);
  onTestFinished(() => corner.remove());
  await pointerRestsOn(corner);
}

export async function pointerRestsOn(element: Element): Promise<void> {
  await userEvent.hover(element);
  await framesDrawn();
}

export const boxOf = (element: Element) => element.getBoundingClientRect();

export async function tabToTheTarget(page: ReturnType<typeof tooltipPage>) {
  page.get("before").focus();
  await userEvent.keyboard("{Tab}");
  expect(document.activeElement).toBe(page.get("target"));
}
