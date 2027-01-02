import { expect, test } from "vite-plus/test";
import type { ComponentName } from "#/tests/fixtures.ts";
import { fixtureNames, fixtureView, inThePage } from "#/tests/fixture-view.ts";

const events = {
  onMouseOver: new MouseEvent("mouseover", { bubbles: true }),
  onMouseEnter: new MouseEvent("mouseenter"),
  onMouseLeave: new MouseEvent("mouseleave"),
  onFocusIn: new FocusEvent("focusin", { bubbles: true }),
  onFocusOut: new FocusEvent("focusout", { bubbles: true }),
  onBlur: new FocusEvent("blur"),
  onKeyDown: new KeyboardEvent("keydown", { key: "a", bubbles: true }),
  onMouseDown: new MouseEvent("mousedown", { bubbles: true }),
  onDblClick: new MouseEvent("dblclick", { bubbles: true }),
  onFocus: new FocusEvent("focus"),
  onClick: new MouseEvent("click", { bubbles: true }),
} satisfies Record<string, Event>;

type Handler = keyof typeof events;

const handlers = Object.keys(events) as Handler[];
const onTheTarget = new Set<Handler>(["onClick", "onMouseEnter", "onMouseLeave"]);

const heardElsewhere: Partial<Record<ComponentName, readonly Handler[]>> = {
  PinInput: ["onMouseEnter", "onMouseLeave", "onFocus", "onBlur"],
  TimePicker: ["onFocus", "onBlur"],
  Tooltip: handlers.filter((handler) => !onTheTarget.has(handler)),
  TooltipFloating: handlers,
};

const whereAPressIsHeard: Partial<Record<ComponentName, object>> = {
  Button: { loading: false },
  IconButton: { loading: false },
};

test.each(fixtureNames)(
  "%s calls each handler its app gives once for an event on the element of its ref, but those listed as heard elsewhere",
  (name) => {
    const heard: Handler[] = [];
    let element: Element | undefined;
    inThePage(() =>
      fixtureView(name, {
        ...whereAPressIsHeard[name],
        ...Object.fromEntries(
          handlers.map((handler) => [
            handler,
            (event: Event) => {
              if (event === events[handler]) heard.push(handler);
            },
          ]),
        ),
        ref: (given: Element) => (element = given),
      }),
    );
    for (const handler of handlers) element?.dispatchEvent(events[handler]);
    const unheard = heardElsewhere[name] ?? [];
    expect(heard).toEqual(handlers.filter((handler) => !unheard.includes(handler)));
  },
);
