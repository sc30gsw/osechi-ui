import { type JSX, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

export const library = (await import("#/dist/index.js")) as typeof Library;

const { OsechiProvider, Popover } = library;

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
await new Promise((loaded, failed) => {
  stylesheet.addEventListener("load", loaded);
  stylesheet.addEventListener("error", () => failed(new Error(`${stylesheet.href} did not load.`)));
  document.head.append(stylesheet);
});

export function refusesDiagnosticsInEveryTest(): void {
  let gate: SolidDiagnosticsGate;
  beforeEach(() => {
    gate = openSolidDiagnosticsGate({ exclusive: true });
  });
  afterEach(() => {
    for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
    expect(gate.finishDescribed()).toEqual([]);
  });
}

export type Log = { readonly said: string[]; readonly say: (what: string) => () => void };

export function logged(): Log {
  const said: string[] = [];
  return { said, say: (what) => () => void said.push(what) };
}

export const listeners = ({ said, say }: Log): Partial<Library.PopoverProps> => ({
  onChange: (opened) => void said.push(`change:${opened}`),
  onOpen: say("open"),
  onClose: say("close"),
  onDismiss: say("dismiss"),
});

export function shown(view: () => unknown) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(() => <OsechiProvider>{view() as never}</OsechiProvider>, host);
  flush();
  const find = (name: string) => document.querySelector<HTMLElement>(`[data-testid="${name}"]`);
  const get = (name: string) => {
    const found = find(name);
    if (found === null) throw new Error(`the page has no ${name}.`);
    return found;
  };
  return {
    host,
    find,
    get,
    [Symbol.dispose]() {
      dispose();
      host.remove();
      flush();
    },
  };
}

export type Place = Readonly<Record<"left" | "top", number>>;

export function basic(
  given: Partial<Library.PopoverProps> = {},
  at: Place = { left: 150, top: 200 },
  beside?: () => JSX.Element,
  around: (popover: () => JSX.Element) => JSX.Element = (popover) => popover(),
) {
  const [props, setProps] = createSignal(given);
  const page = shown(() => (
    <>
      <button data-testid="before" type="button">
        Before
      </button>
      <div style={{ position: "absolute", left: `${at.left}px`, top: `${at.top}px` }}>
        {around(() => (
          <Popover {...props()}>
            <Popover.Target>
              <button data-testid="target" style={{ width: "100px", height: "40px" }} type="button">
                Target
              </button>
            </Popover.Target>
            {beside?.()}
            <Popover.Dropdown data-testid="dropdown">
              <div style={{ width: "160px", height: "60px" }}>
                <input aria-label="Name" data-testid="input" style={{ width: "80px" }} />
              </div>
            </Popover.Dropdown>
          </Popover>
        ))}
      </div>
      <button data-testid="after" type="button">
        After
      </button>
    </>
  ));
  const isOpen = () => page.find("dropdown")?.matches(":popover-open") === true;
  return {
    ...page,
    setProps: (next: Partial<Library.PopoverProps>) => {
      setProps((held) => ({ ...held, ...next }));
      flush();
    },
    isOpen,
    opens: () => expect.poll(isOpen).toBe(true),
    closes: () => expect.poll(isOpen).toBe(false),
    [Symbol.dispose]: page[Symbol.dispose],
  };
}
