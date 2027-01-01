import { createEffect, createMemo, createSignal, onSettled, runWithOwner } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { createClickOutside, createFocusReturn, createFocusWithin } from "#/src/index.ts";
import { expectNoAxeViolations } from "#/tests/support/accessibility.ts";
import { flush, mount, unmount } from "#/tests/support/browser-harness.ts";
import { attached, button, focusedId } from "#/tests/support/dom.ts";
import { modelGraph, varsOf } from "#/tests/support/model-graph.ts";
import { booleanIn, keyOf, stringIn } from "../../../scripts/formal/tla-value.ts";

function surface() {
  const trigger = button("trigger");
  const element = attached(document.createElement("div"));
  element.style.padding = "8px";
  const inside = button("inside", element);
  const [opened, setOpened] = createSignal(false);
  const open = () => {
    trigger.focus();
    setOpened(true);
    flush();
    inside.focus();
  };
  const close = () => {
    setOpened(false);
    flush();
  };
  return { trigger, element, inside, opened, setOpened, open, close };
}

test("closing returns focus at once to the element that had it when the surface opened, when focus is then on the body", () => {
  const { opened, open, close, inside } = surface();
  mount(() => createFocusReturn({ opened }));

  open();
  inside.remove();
  close();
  expect(focusedId()).toBe("trigger");
});

test("closing returns focus when nothing on the page has it", () => {
  const { trigger, opened, open, close } = surface();
  mount(() => createFocusReturn({ opened }));

  open();
  Object.defineProperty(document, "activeElement", { value: null, configurable: true });
  onTestFinished(() => void Reflect.deleteProperty(document, "activeElement"));
  close();
  Reflect.deleteProperty(document, "activeElement");
  expect(focusedId()).toBe(trigger.id);
});

test("returnFocus returned from onSettled returns focus as its component leaves, and a region around the target sees it arrive", () => {
  const { trigger, inside, opened, open } = surface();
  const [shown, setShown] = createSignal(true);
  const region = mount(() => {
    const component = createMemo(() => {
      if (!shown()) return;
      const returnFocus = createFocusReturn({ opened });
      onSettled(() => returnFocus);
    });
    createEffect(component, () => undefined);
    return createFocusWithin<HTMLElement>();
  });
  region.ref(trigger);
  flush();
  open();

  setShown(false);
  flush();
  inside.remove();
  flush();
  expect([focusedId(), region.focused()]).toEqual(["trigger", true]);
});

test("focus still inside the surface when it closes is returned, and without the surface it stays", () => {
  const seen: string[] = [];
  for (const withSurface of [true, false]) {
    document.body.replaceChildren();
    const { opened, open, close, element } = surface();
    mount(() => createFocusReturn({ opened, surface: withSurface ? () => element : undefined }));

    open();
    close();
    seen.push(focusedId());
    unmount();
  }
  expect(seen).toEqual(["trigger", "inside"]);
});

test("a press on a focusable element outside that closes the surface leaves focus there, and typing reaches it", async () => {
  const { opened, setOpened, open, element } = surface();
  const search = attached(document.createElement("input"));
  search.setAttribute("aria-label", "Search");
  mount(() => createFocusReturn({ opened, surface: () => element }));
  const region = mount(() => createClickOutside(() => setOpened(false), null, null, opened));
  region(element);
  flush();

  open();
  await userEvent.click(search);
  flush();
  await userEvent.keyboard("abc");
  expect([opened(), focusedId(), search.value]).toEqual([false, "INPUT", "abc"]);
});

test("nothing happens when it is created: a surface open from the start remembers nothing", () => {
  const { inside } = surface();
  const [opened, setOpened] = createSignal(true);
  mount(() => createFocusReturn({ opened }));
  inside.focus();

  setOpened(false);
  flush();
  expect(focusedId()).toBe("inside");
});

test("opened recomputed to the same value is no change: an open surface keeps the element it remembered, and a closed one leaves focus alone", () => {
  const { trigger, inside } = surface();
  const [app, setApp] = createSignal({ opened: false, draft: "" });
  const change = (next: Partial<ReturnType<typeof app>>) => {
    setApp({ ...app(), ...next });
    flush();
  };
  mount(() => createFocusReturn({ opened: () => app().opened }));
  const seen: string[] = [];

  trigger.focus();
  change({ opened: true });
  inside.focus();
  change({ draft: "typed inside" });
  inside.blur();
  change({ opened: false });
  seen.push(focusedId());
  trigger.blur();
  change({ draft: "typed later" });
  seen.push(focusedId());
  expect(seen).toEqual(["trigger", "nothing"]);
});

test("a surface open from the start remembers nothing when opened is recomputed to the same value before any change", () => {
  const { trigger } = surface();
  const [app, setApp] = createSignal({ opened: true, draft: "" });
  mount(() => createFocusReturn({ opened: () => app().opened }));
  trigger.focus();
  setApp({ opened: true, draft: "typed" });
  flush();
  trigger.blur();

  setApp({ opened: false, draft: "typed" });
  flush();
  expect(focusedId()).toBe("nothing");
});

test("opened that reads undefined at first, then turns true and false, returns focus", () => {
  const { trigger } = surface();
  const [app, setApp] = createSignal<{ opened?: boolean }>({});
  mount(() => createFocusReturn({ opened: () => app().opened as boolean }));

  trigger.focus();
  setApp({ opened: true });
  flush();
  trigger.blur();
  setApp({ opened: false });
  flush();
  expect(focusedId()).toBe("trigger");
});

test("a change before the first flush is a change: opening at once remembers the focused element", () => {
  const { trigger } = surface();
  const [opened, setOpened] = createSignal(false);
  trigger.focus();
  mount(() => {
    createFocusReturn({ opened });
    runWithOwner(null, () => setOpened(true));
  });
  trigger.blur();
  setOpened(false);
  flush();
  expect(focusedId()).toBe("trigger");
});

test("shouldReturnFocus is read when the surface closes, and once the owner is disposed closing returns nothing", () => {
  const { opened, open, close, inside } = surface();
  const [shouldReturnFocus, setShouldReturnFocus] = createSignal(true);
  mount(() => createFocusReturn({ opened, shouldReturnFocus }));
  const seen: string[] = [];

  open();
  setShouldReturnFocus(false);
  inside.blur();
  close();
  seen.push(focusedId());
  setShouldReturnFocus(true);
  open();
  inside.blur();
  unmount();
  close();
  seen.push(focusedId());
  expect(seen).toEqual(["nothing", "nothing"]);
});

test("an element that left the page is not focused, and that is no error; put back, it gets focus again", () => {
  const { opened, open, close, trigger, inside } = surface();
  const returnFocus = mount(() => createFocusReturn({ opened }));

  open();
  trigger.remove();
  inside.blur();
  close();
  expect(focusedId()).toBe("nothing");
  expect(() => returnFocus()).not.toThrow();
  document.body.append(trigger);
  returnFocus();
  expect(focusedId()).toBe("trigger");
});

test("returnFocus focuses the remembered element at once without scrolling, and does nothing once the owner is disposed", () => {
  const { opened, open, close, trigger, inside } = surface();
  attached(document.createElement("div")).style.height = "3000px";
  const returnFocus = mount(() => createFocusReturn({ opened, shouldReturnFocus: false }));
  open();
  window.scrollTo(0, document.body.scrollHeight);
  const scrolled = window.scrollY;
  expect(scrolled).toBeGreaterThan(0);

  returnFocus();
  expect([focusedId(), window.scrollY]).toEqual(["trigger", scrolled]);
  inside.focus();
  close();
  unmount();
  returnFocus();
  expect(focusedId()).toBe("inside");
  expect(trigger.isConnected).toBe(true);
  window.scrollTo(0, 0);
});

test("the page around a surface that returned focus has no WCAG 2.2 A or AA violation", async () => {
  const { opened, open, close, inside } = surface();
  mount(() => createFocusReturn({ opened }));

  open();
  inside.blur();
  close();
  expect(focusedId()).toBe("trigger");
  await expectNoAxeViolations(document.body);
});

const focusReturn = await modelGraph("formal/focus/FocusReturn.tla.ts");
const inFocusReturn = "the focus return replay";
const toldPlaces: Readonly<Record<string, string>> = {
  body: "on the body",
  insideTheSurface: "inside the surface",
  elsewhere: "on an element outside",
};
const placesInAPageWithABody = Object.keys(toldPlaces);

test(
  "the focus return model takes a step with focus on nothing at the close, besides the places the page replay reaches, which a document with a body never does",
  { tags: ["rule:restated-model-tied"] },
  () => {
    const places = new Set(
      focusReturn.initial.map(({ vars }) => stringIn(vars.focus, inFocusReturn)),
    );
    expect([...places].filter((place) => !placesInAPageWithABody.includes(place))).toEqual([
      "nothing",
    ]);
  },
);

const closesOfFocusReturn = focusReturn.initial.filter(({ vars }) =>
  placesInAPageWithABody.includes(stringIn(vars.focus, inFocusReturn)),
);

for (const start of closesOfFocusReturn) {
  const place = stringIn(start.vars.focus, inFocusReturn);
  const surfaceGiven = booleanIn(start.vars.surfaceGiven, inFocusReturn);
  const shouldReturnFocus = booleanIn(start.vars.shouldReturnFocus, inFocusReturn);
  test(
    `the step the focus return model takes when the surface closes with focus ${toldPlaces[place]}, ${surfaceGiven ? "the surface given" : "no surface given"} and shouldReturnFocus ${shouldReturnFocus ? "on" : "off"}: focus returns exactly when the model says`,
    { tags: ["rule:restated-model-tied"] },
    () => {
      const [edge] = focusReturn.out.get(start.id) ?? [];
      if (edge === undefined) throw new Error(`the model takes no step from ${keyOf(start.vars)}.`);
      const { opened, open, close, element, inside } = surface();
      const elsewhere = button("elsewhere");
      mount(() =>
        createFocusReturn({
          opened,
          shouldReturnFocus,
          surface: surfaceGiven ? () => element : undefined,
        }),
      );

      open();
      if (place === "body") inside.blur();
      if (place === "elsewhere") elsewhere.focus();
      const left = focusedId();
      close();
      const returned = booleanIn(varsOf(focusReturn, edge.to).returned, inFocusReturn);
      expect(focusedId()).toBe(returned ? "trigger" : left);
    },
  );
}
