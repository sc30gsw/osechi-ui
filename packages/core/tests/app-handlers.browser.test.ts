import { expect, test } from "vite-plus/test";
import { components, loadingButtonComponents } from "#/tests/fixtures.ts";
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
const unheardOnTheRef = new Map<string, readonly string[]>(
  components.map(([name, { handlersHeardOffItsRef = [], handlersNotTaken = [] }]) => [
    name,
    [...handlersHeardOffItsRef, ...handlersNotTaken],
  ]),
);

test.each(fixtureNames)(
  "%s calls each handler its app gives once for an event on the element of its ref, but those its fixture says it hears elsewhere or does not take",
  (name) => {
    const heard: Handler[] = [];
    let element: Element | undefined;
    inThePage(() =>
      fixtureView(name, {
        ...(loadingButtonComponents.includes(name) ? { loading: false } : {}),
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
    const unheard = unheardOnTheRef.get(name) ?? [];
    expect(heard).toEqual(handlers.filter((handler) => !unheard.includes(handler)));
  },
);
