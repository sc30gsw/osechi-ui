import { expect, vi } from "vite-plus/test";
import { fixture } from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference, Rendered } from "#/spec/format.ts";
import type * as Library from "#/src/index.ts";

const reference = {
  props: [],
  parts: [],
  variables: [],
  exports: ["createDelayedHover"],
} as const satisfies Reference;

const target = fixture("Box", {}, "Target");

type Hover = Library.DelayedHoverHandlers & {
  readonly calls: () => string[];
  readonly after: (milliseconds: number) => string[];
};

type Delays = Pick<Library.DelayedHoverOptions, "openDelay" | "closeDelay">;

function hovering(
  { exports, inside }: Rendered,
  delays: Delays,
  check: (hover: Hover) => void,
  handlers: Partial<Library.DelayedHoverOptions> = {},
): void {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  try {
    const { createDelayedHover } = exports as unknown as typeof Library;
    const called: string[] = [];
    const options = Object.defineProperties(
      { open: () => called.push("open"), close: () => called.push("close"), ...delays },
      Object.getOwnPropertyDescriptors(handlers),
    );
    const calls = () => called.splice(0);
    check({
      ...inside(() => createDelayedHover(options)),
      calls,
      after: (milliseconds) => {
        vi.advanceTimersByTime(milliseconds);
        return calls();
      },
    });
  } finally {
    vi.useRealTimers();
  }
}

export const createDelayedHoverSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "createDelayedHover.open.at-once",
      says: "openDropdown calls open before it returns with no openDelay and with 0, whatever closeDelay is",
      about: "export createDelayedHover",
      fixture: target,
      assert: (rendered) => {
        for (const openDelay of [undefined, 0]) {
          hovering(rendered, { openDelay, closeDelay: 100 }, ({ openDropdown, calls, after }) => {
            openDropdown();
            expect(calls(), `openDelay ${openDelay}`).toEqual(["open"]);
            expect(after(1000), "later").toEqual([]);
          });
        }
      },
      status: "holds",
    },
    {
      id: "createDelayedHover.close.at-once",
      says: "closeDropdown calls close before it returns with no closeDelay and with 0, whatever openDelay is",
      about: "export createDelayedHover",
      fixture: target,
      assert: (rendered) => {
        for (const closeDelay of [undefined, 0]) {
          hovering(rendered, { openDelay: 100, closeDelay }, ({ closeDropdown, calls, after }) => {
            closeDropdown();
            expect(calls(), `closeDelay ${closeDelay}`).toEqual(["close"]);
            expect(after(1000), "later").toEqual([]);
          });
        }
      },
      status: "holds",
    },
    {
      id: "createDelayedHover.clear-timeouts.drops",
      says: "clearTimeouts drops the call that waits, and a later one runs after its delay",
      about: "export createDelayedHover",
      fixture: target,
      assert: (rendered) =>
        hovering(rendered, { openDelay: 100 }, ({ openDropdown, clearTimeouts, after }) => {
          openDropdown();
          clearTimeouts();
          expect(after(1000), "dropped").toEqual([]);
          openDropdown();
          expect(after(100), "asked again").toEqual(["open"]);
        }),
      status: "holds",
    },
    {
      id: "createDelayedHover.open.after-the-delay",
      says: "openDropdown calls open once, openDelay milliseconds later",
      about: "export createDelayedHover",
      fixture: target,
      assert: (rendered) => {
        hovering(rendered, { openDelay: 200, closeDelay: 50 }, ({ openDropdown, after }) => {
          openDropdown();
          expect(after(199), "just before").toEqual([]);
          expect(after(1), "at 200").toEqual(["open"]);
          expect(after(1000), "later").toEqual([]);
        });
      },
      status: "holds",
    },
    {
      id: "createDelayedHover.close.after-the-delay",
      says: "closeDropdown calls close once, closeDelay milliseconds later",
      about: "export createDelayedHover",
      fixture: target,
      assert: (rendered) => {
        hovering(rendered, { openDelay: 50, closeDelay: 200 }, ({ closeDropdown, after }) => {
          closeDropdown();
          expect(after(199), "just before").toEqual([]);
          expect(after(1), "at 200").toEqual(["close"]);
          expect(after(1000), "later").toEqual([]);
        });
      },
      status: "holds",
    },
    {
      id: "createDelayedHover.order.the-last-call-wins",
      says: "each call drops the one that waits, one of its own kind too, whose delay starts again",
      about: "export createDelayedHover",
      fixture: target,
      assert: (rendered) => {
        hovering(rendered, { openDelay: 100, closeDelay: 100 }, (hover) => {
          hover.openDropdown();
          expect(hover.after(60), "before openDelay ends").toEqual([]);
          hover.closeDropdown();
          expect(hover.after(1000), "a pointer that left").toEqual(["close"]);
          hover.closeDropdown();
          expect(hover.after(60), "before closeDelay ends").toEqual([]);
          hover.openDropdown();
          expect(hover.after(1000), "a pointer that came back").toEqual(["open"]);
          hover.openDropdown();
          expect(hover.after(60), "the first of two").toEqual([]);
          hover.openDropdown();
          expect(hover.after(60), "the delay started again").toEqual([]);
          expect(hover.after(40), "the second of two").toEqual(["open"]);
        });
        hovering(rendered, { openDelay: 100 }, ({ openDropdown, closeDropdown, after }) => {
          openDropdown();
          closeDropdown();
          expect(after(1000), "a close at once drops the open").toEqual(["close"]);
        });
      },
      status: "holds",
    },
    {
      id: "createDelayedHover.delay.read-at-each-call",
      says: "a delay given as an accessor is read at each call, and a change of it leaves the call that waits",
      about: "export createDelayedHover",
      fixture: target,
      assert: (rendered) => {
        const delay = { open: 100 };
        hovering(rendered, { openDelay: () => delay.open }, ({ openDropdown, after }) => {
          openDropdown();
          delay.open = 300;
          expect(after(100), "the delay of the call").toEqual(["open"]);
          openDropdown();
          expect(after(299), "the new delay").toEqual([]);
          expect(after(1), "at 300").toEqual(["open"]);
        });
      },
      status: "holds",
    },
    {
      id: "createDelayedHover.callback.read-when-called",
      says: "the open and close that run are the ones the options hold when the delay ends",
      about: "export createDelayedHover",
      fixture: target,
      assert: (rendered) => {
        const heard: string[] = [];
        const page = { name: "first" };
        const told = (request: string) => {
          const { name } = page;
          return () => heard.push(`${name} ${request}`);
        };
        hovering(
          rendered,
          { openDelay: 100, closeDelay: 100 },
          ({ openDropdown, closeDropdown, after }) => {
            openDropdown();
            page.name = "second";
            after(100);
            closeDropdown();
            page.name = "third";
            after(100);
          },
          {
            get open() {
              return told("open");
            },
            get close() {
              return told("close");
            },
          },
        );
        expect(heard).toEqual(["second open", "third close"]);
      },
      status: "holds",
    },
    {
      id: "createDelayedHover.owner.leaves",
      says: "once the component that made the hook has left the page, a call that waits never runs and a later one does nothing and reads no delay",
      about: "export createDelayedHover",
      fixture: target,
      assert: (rendered) => {
        const read: string[] = [];
        const delays: Delays = {
          openDelay: () => {
            read.push("openDelay");
            return 100;
          },
          closeDelay: () => {
            read.push("closeDelay");
            return 0;
          },
        };
        hovering(rendered, delays, ({ openDropdown, closeDropdown, calls, after }) => {
          openDropdown();
          expect(read.splice(0), "while it is on the page").toEqual(["openDelay"]);
          rendered.leave();
          expect(vi.getTimerCount(), "the timers left").toBe(0);
          expect(after(1000), "after it left").toEqual([]);
          closeDropdown();
          expect(calls(), "a close at once after it left").toEqual([]);
          openDropdown();
          expect(after(1000), "a delayed open after it left").toEqual([]);
          expect(read, "the delays read after it left").toEqual([]);
        });
      },
      status: "holds",
    },
  ],
};
