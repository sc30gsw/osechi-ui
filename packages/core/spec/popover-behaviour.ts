import type { Rendered } from "#/spec/format.ts";
import { expect, vi } from "vite-plus/test";
import { fixture, unbuilt } from "#/spec/fixtures.ts";
import { escape, focused, pause } from "#/spec/modal-actions.ts";
import {
  dropdownOf,
  isShown,
  opened,
  popover,
  type PopoverEntry,
  shows,
  soon,
} from "#/spec/popover-reference.ts";

const heard: string[] = [];

const says = (what: string) => () => void heard.push(what);

const listeners = {
  onChange: (next: unknown) => void heard.push(`change ${String(next)}`),
  onOpen: says("open"),
  onClose: says("close"),
  onDismiss: says("dismiss"),
};

function outside(type = "mousedown", on: Element = document.documentElement): void {
  on.dispatchEvent(new Event(type, { bubbles: true, cancelable: true, composed: true }));
}

const twoButtons = [
  unbuilt("Button", {}, "First"),
  unbuilt("Button", { "data-autofocus": "" }, "Marked"),
];

const held = (entry: Omit<PopoverEntry, "status">): PopoverEntry => ({
  ...entry,
  assert: async (rendered) => {
    heard.length = 0;
    await entry.assert(rendered);
  },
  status: "holds",
});

async function opensWithFocusInside(rendered: Rendered) {
  rendered.root.focus();
  rendered.root.click();
  await shows(rendered);
  dropdownOf(rendered).querySelector("button")?.focus();
}

async function growsIn150ms(rendered: Rendered) {
  await shows(rendered);
  const style = getComputedStyle(dropdownOf(rendered));
  expect(style.transitionProperty).toBe("opacity, transform");
  expect(style.transitionDuration).toBe("0.15s");
}

function movesFrom(element: HTMLElement): unknown {
  const move = element
    .getAnimations()
    .find((each) => each instanceof CSSTransition && each.transitionProperty === "transform");
  return move?.effect instanceof KeyframeEffect
    ? move.effect.getKeyframes()[0]?.transform
    : undefined;
}

const states: readonly PopoverEntry[] = [
  held({
    id: "Popover.state.uncontrolled",
    says: "a press on the target opens the dropdown, and the next one closes it",
    about: "export PopoverTarget",
    fixture: popover(),
    assert: async (rendered) => {
      expect(isShown(rendered), "at first").toBe(false);
      rendered.root.click();
      await shows(rendered);
      rendered.root.click();
      await shows(rendered, false);
    },
  }),
  held({
    id: "Popover.state.default-opened",
    says: "defaultOpened opens the dropdown at first, and a press on the target closes it",
    about: "prop defaultOpened",
    fixture: popover({ defaultOpened: true }),
    assert: async (rendered) => {
      await shows(rendered);
      rendered.root.click();
      await shows(rendered, false);
    },
  }),
  held({
    id: "Popover.state.controlled",
    says: "with opened given, a press on the target changes nothing and calls no onChange, and opened alone decides",
    about: "prop opened",
    fixture: popover({ opened: false, ...listeners }),
    assert: async (rendered) => {
      rendered.root.click();
      await pause(50);
      expect(isShown(rendered), "after a press").toBe(false);
      expect(heard).toEqual([]);
      rendered.update({ opened: true });
      await shows(rendered);
      rendered.update({ opened: false });
      await shows(rendered, false);
    },
  }),
  held({
    id: "Popover.state.controlled-asks",
    says: "with opened given, a press outside and Escape in the dropdown call onChange with false, and the dropdown stays until opened changes",
    about: "prop onChange",
    fixture: opened({ onChange: listeners.onChange }),
    assert: async (rendered) => {
      await shows(rendered);
      outside();
      await soon(() => expect(heard).toEqual(["change false"]));
      escape(dropdownOf(rendered));
      await pause(50);
      expect(heard).toEqual(["change false", "change false"]);
      expect(isShown(rendered), "still open").toBe(true);
    },
  }),
  held({
    id: "Popover.state.on-change",
    says: "onChange is called with true, then with false, once each, as the target is pressed twice",
    about: "prop onChange",
    fixture: popover({ onChange: listeners.onChange }),
    assert: async (rendered) => {
      rendered.root.click();
      await shows(rendered);
      rendered.root.click();
      await shows(rendered, false);
      expect(heard).toEqual(["change true", "change false"]);
    },
  }),
  held({
    id: "Popover.state.on-open-on-close",
    says: "onOpen is called once as it opens and onClose once as it closes, and neither when it mounts",
    about: "prop onOpen",
    fixture: popover({ onOpen: listeners.onOpen, onClose: listeners.onClose }),
    assert: async (rendered) => {
      await pause(20);
      expect(heard, "at the mount").toEqual([]);
      rendered.root.click();
      await shows(rendered);
      expect(heard).toEqual(["open"]);
      rendered.root.click();
      await shows(rendered, false);
      expect(heard).toEqual(["open", "close"]);
    },
  }),
  held({
    id: "Popover.state.callbacks-controlled",
    says: "as the app changes opened, onOpen and onClose are called and onChange is not",
    about: "prop onClose",
    fixture: popover({ opened: false, ...listeners }),
    assert: async (rendered) => {
      rendered.update({ opened: true });
      await shows(rendered);
      rendered.update({ opened: false });
      await shows(rendered, false);
      expect(heard).toEqual(["open", "close"]);
    },
  }),
  held({
    id: "Popover.state.callback-order",
    says: "a press outside calls onChange, onDismiss and onClose in that order",
    about: "prop onDismiss",
    fixture: popover({ defaultOpened: true, ...listeners }),
    assert: async (rendered) => {
      await shows(rendered);
      heard.length = 0;
      outside();
      await shows(rendered, false);
      expect(heard).toEqual(["change false", "dismiss", "close"]);
    },
  }),
  held({
    id: "Popover.state.disabled",
    says: "disabled shows no dropdown, also with opened, and a press on the target opens nothing",
    about: "prop disabled",
    fixture: popover({ disabled: true, defaultOpened: true, ...listeners }),
    assert: async (rendered) => {
      rendered.root.click();
      await pause(50);
      expect(rendered.all({ of: "PopoverDropdown", part: "root" }), "dropdowns").toHaveLength(0);
      expect(heard).toEqual([]);
    },
  }),
];

const inside = (rendered: Parameters<typeof dropdownOf>[0]) => escape(dropdownOf(rendered));

const dismissals: readonly PopoverEntry[] = [
  held({
    id: "Popover.dismiss.outside",
    says: "a press outside closes it and calls onDismiss once, and one on the target or in the dropdown is not outside",
    about: "prop closeOnClickOutside",
    fixture: popover({ defaultOpened: true, onDismiss: listeners.onDismiss }),
    assert: async (rendered) => {
      await shows(rendered);
      outside("mousedown", dropdownOf(rendered));
      outside("mousedown", rendered.root);
      await pause(20);
      expect(heard, "inside").toEqual([]);
      outside();
      await shows(rendered, false);
      expect(heard).toEqual(["dismiss"]);
    },
  }),
  held({
    id: "Popover.dismiss.outside-off",
    says: "closeOnClickOutside={false} keeps it open under a press outside, and calls no onDismiss",
    about: "prop closeOnClickOutside",
    fixture: popover({
      defaultOpened: true,
      closeOnClickOutside: false,
      onDismiss: listeners.onDismiss,
    }),
    assert: async (rendered) => {
      await shows(rendered);
      outside();
      await pause(50);
      expect(isShown(rendered), "open").toBe(true);
      expect(heard).toEqual([]);
    },
  }),
  held({
    id: "Popover.dismiss.outside-events",
    says: "the events clickOutsideEvents lists close it, and the default ones no longer do",
    about: "prop clickOutsideEvents",
    fixture: popover({ defaultOpened: true, clickOutsideEvents: ["contextmenu"] }),
    assert: async (rendered) => {
      await shows(rendered);
      outside();
      outside("touchstart");
      await pause(50);
      expect(isShown(rendered), "after the default events").toBe(true);
      outside("contextmenu");
      await shows(rendered, false);
    },
  }),
  held({
    id: "Popover.dismiss.outside-default-events",
    says: "with clickOutsideEvents unset a mousedown and a touchstart outside each close it",
    about: "prop clickOutsideEvents",
    fixture: popover({ defaultOpened: true }),
    assert: async (rendered) => {
      await shows(rendered);
      outside("mousedown");
      await shows(rendered, false);
      rendered.root.click();
      await shows(rendered);
      outside("touchstart");
      await shows(rendered, false);
    },
  }),
  held({
    id: "Popover.dismiss.outside-stopped",
    says: "a press outside whose propagation an element stops keeps it open, and closes it with clickOutsideCapture",
    about: "prop clickOutsideCapture",
    fixture: popover({ defaultOpened: true }),
    assert: async (rendered) => {
      const stops = document.createElement("div");
      stops.addEventListener("mousedown", (event) => event.stopPropagation());
      rendered.container.append(stops);
      await shows(rendered);
      outside("mousedown", stops);
      await pause(50);
      expect(isShown(rendered), "with no capture").toBe(true);
      rendered.update({ clickOutsideCapture: true });
      outside("mousedown", stops);
      await shows(rendered, false);
    },
  }),
  held({
    id: "Popover.dismiss.outside-while-closed",
    says: "a press on the page while it is closed calls no onDismiss, also with keepMounted",
    about: "prop onDismiss",
    fixture: popover({ keepMounted: true, onDismiss: listeners.onDismiss }),
    assert: async () => {
      outside();
      await pause(50);
      expect(heard).toEqual([]);
    },
  }),
  held({
    id: "Popover.dismiss.escape",
    says: "Escape in the dropdown closes it, calls onDismiss once and gives focus back",
    about: "prop closeOnEscape",
    fixture: popover({ onDismiss: listeners.onDismiss }, { content: twoButtons }),
    assert: async (rendered) => {
      await opensWithFocusInside(rendered);
      escape();
      await shows(rendered, false);
      expect(heard).toEqual(["dismiss"]);
      await soon(() => expect(focused(), "focus").toBe(rendered.root));
    },
  }),
  held({
    id: "Popover.dismiss.escape-off",
    says: "closeOnEscape={false} keeps it open under Escape in the dropdown, and calls no onDismiss",
    about: "prop closeOnEscape",
    fixture: popover({
      defaultOpened: true,
      closeOnEscape: false,
      onDismiss: listeners.onDismiss,
    }),
    assert: async (rendered) => {
      await shows(rendered);
      inside(rendered);
      await pause(50);
      expect(isShown(rendered), "open").toBe(true);
      expect(heard).toEqual([]);
    },
  }),
  held({
    id: "Popover.dismiss.escape-on-target",
    says: "Escape on the target keeps it open",
    about: "prop closeOnEscape",
    decision: "Q530",
    fixture: popover({ defaultOpened: true, onDismiss: listeners.onDismiss }),
    assert: async (rendered) => {
      await shows(rendered);
      rendered.root.focus();
      escape();
      await pause(50);
      expect(isShown(rendered), "open").toBe(true);
      expect(heard).toEqual([]);
    },
  }),
  held({
    id: "Popover.dismiss.escape-in-modal",
    says: "Escape in the dropdown of a Popover inside an open Modal closes the Popover alone, and the next one asks the Modal",
    about: "prop closeOnEscape",
    fixture: unbuilt(
      "Modal",
      { label: "Modal", opened: true, withinPortal: false, onClose: says("modal") },
      [popover({ defaultOpened: true, hideDetached: false, onDismiss: listeners.onDismiss })],
    ),
    assert: async (rendered) => {
      await shows(rendered);
      inside(rendered);
      await shows(rendered, false);
      expect(heard).toEqual(["dismiss"]);
      escape(rendered.at({ of: "Modal", part: "content" }));
      await soon(() => expect(heard).toEqual(["dismiss", "modal"]));
    },
  }),
  held({
    id: "Popover.dismiss.escape-nested-modal",
    says: "Escape in a Modal inside the dropdown of a Popover asks the Modal alone",
    about: "prop closeOnEscape",
    fixture: popover(
      { defaultOpened: true, onDismiss: listeners.onDismiss },
      {
        content: [
          unbuilt(
            "Modal",
            { label: "Modal", opened: true, withinPortal: false, onClose: says("modal") },
            "Body",
          ),
        ],
      },
    ),
    assert: async (rendered) => {
      await shows(rendered);
      const content = rendered.at({ of: "Modal", part: "content" });
      await soon(() => expect(content.matches(":popover-open"), "the Modal").toBe(true));
      escape(content);
      await soon(() => expect(heard).toEqual(["modal"]));
      expect(isShown(rendered), "the Popover").toBe(true);
    },
  }),
  held({
    id: "Popover.dismiss.nested-press",
    says: "a press in the portaled dropdown of a Popover inside another closes the outer one, and the inner one with it",
    about: "prop closeOnClickOutside",
    decision: "Q530",
    fixture: popover(
      { defaultOpened: true, withinPortal: true },
      { content: [popover({ defaultOpened: true, withinPortal: true })] },
    ),
    assert: async ({ all }) => {
      const dropdowns = () => all({ of: "PopoverDropdown", part: "root" });
      const [innermost] = await vi.waitFor(() => {
        const found = dropdowns().filter((dropdown) => dropdown.querySelector("button") === null);
        expect(dropdowns(), "the open dropdowns").toHaveLength(2);
        expect(found, "the inner dropdown").toHaveLength(1);
        return found;
      });
      if (innermost !== undefined) outside("mousedown", innermost);
      await soon(() => expect(dropdowns(), "after the press").toHaveLength(0));
    },
  }),
  held({
    id: "Popover.dismiss.escape-key-down",
    says: "an onKeyDown on the dropdown hears Escape before it closes, and one that prevents the default keeps it open",
    about: "export PopoverDropdown",
    fixture: popover(
      { defaultOpened: true },
      {
        ofDropdown: {
          onKeyDown: (event: KeyboardEvent) => {
            heard.push(event.key);
            if (heard.length === 1) event.preventDefault();
          },
        },
      },
    ),
    assert: async (rendered) => {
      await shows(rendered);
      inside(rendered);
      await pause(50);
      expect(isShown(rendered), "with the default prevented").toBe(true);
      inside(rendered);
      await shows(rendered, false);
      expect(heard).toEqual(["Escape", "Escape"]);
    },
  }),
];

const focusing: readonly PopoverEntry[] = [
  held({
    id: "Popover.focus.return",
    says: "returnFocus gives focus back to the target as it closes",
    about: "prop returnFocus",
    fixture: popover({ returnFocus: true }, { content: twoButtons }),
    assert: async (rendered) => {
      await opensWithFocusInside(rendered);
      rendered.root.click();
      await shows(rendered, false);
      await soon(() => expect(focused(), "focus").toBe(rendered.root));
    },
  }),
  held({
    id: "Popover.focus.return-off",
    says: "with returnFocus unset, focus is not moved as it closes by the target",
    about: "prop returnFocus",
    fixture: popover(),
    assert: async (rendered) => {
      const elsewhere = document.createElement("button");
      rendered.container.append(elsewhere);
      rendered.root.focus();
      rendered.root.click();
      await shows(rendered);
      elsewhere.focus();
      rendered.root.click();
      await shows(rendered, false);
      await pause(50);
      expect(focused(), "focus").toBe(elsewhere);
    },
  }),
  held({
    id: "Popover.focus.trap",
    says: "trapFocus moves focus to the element marked data-autofocus, and Tab on the last stop goes to the first",
    about: "prop trapFocus",
    fixture: popover({ trapFocus: true, defaultOpened: true }, { content: twoButtons }),
    assert: async (rendered) => {
      await shows(rendered);
      const [first, marked] = dropdownOf(rendered).querySelectorAll("button");
      await soon(() => expect(focused(), "focus").toBe(marked));
      marked?.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }),
      );
      expect(focused(), "after Tab").toBe(first);
    },
  }),
  held({
    id: "Popover.focus.trap-off",
    says: "with trapFocus unset, focus stays on the target as it opens, and Tab is left to the page",
    about: "prop trapFocus",
    fixture: popover({}, { content: twoButtons }),
    assert: async (rendered) => {
      rendered.root.focus();
      rendered.root.click();
      await shows(rendered);
      await pause(50);
      expect(focused(), "focus").toBe(rendered.root);
      const tab = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
      rendered.root.dispatchEvent(tab);
      expect(tab.defaultPrevented, "Tab prevented").toBe(false);
    },
  }),
];

const mounting: readonly PopoverEntry[] = [
  held({
    id: "Popover.keep-mounted.closed",
    says: "a closed Popover mounts no dropdown, and with keepMounted a hidden one",
    about: "prop keepMounted",
    fixture: popover(),
    assert: async (rendered) => {
      const dropdowns = () => rendered.all({ of: "PopoverDropdown", part: "root" });
      expect(dropdowns(), "dropdowns").toHaveLength(0);
      rendered.update({ keepMounted: true });
      await soon(() => expect(dropdowns(), "kept dropdowns").toHaveLength(1));
      expect(dropdownOf(rendered).checkVisibility(), "visible").toBe(false);
    },
  }),
  held({
    id: "Popover.keep-mounted.mode",
    says: "a kept closed dropdown is hidden by its attribute, and with keepMountedMode display-none by its style too",
    about: "prop keepMountedMode",
    fixture: popover({ keepMounted: true }),
    assert: async (rendered) => {
      const dropdown = dropdownOf(rendered);
      expect(dropdown.hidden, "hidden").toBe(true);
      expect(dropdown.style.display, "its style with activity").toBe("");
      rendered.update({ keepMountedMode: "display-none" });
      await soon(() => expect(dropdown.style.display, "its style").toBe("none"));
    },
  }),
  held({
    id: "Popover.keep-mounted.placed",
    says: "a kept dropdown is beside its target in each frame it is seen in as it opens",
    about: "prop keepMounted",
    fixture: popover({ keepMounted: true }),
    assert: async (rendered) => {
      const tops = new Set<number>();
      rendered.root.click();
      for (let frame = 0; frame < 6; frame += 1) {
        await new Promise(requestAnimationFrame);
        const dropdown = dropdownOf(rendered);
        if (dropdown.checkVisibility()) {
          tops.add(Math.round(dropdown.getBoundingClientRect().top));
        }
      }
      expect([...tops]).toEqual([Math.round(rendered.root.getBoundingClientRect().bottom + 8)]);
    },
  }),
];

const portals: readonly PopoverEntry[] = [
  held({
    id: "Popover.portal.default",
    says: "with withinPortal unset the dropdown is in the shared portal node, and withinPortal={false} leaves it where it is written",
    about: "prop withinPortal",
    decision: "Q529",
    fixture: fixture("Box", {}, [popover({ opened: true, withinPortal: undefined })]),
    assert: async (rendered) => {
      await shows(rendered);
      const dropdown = dropdownOf(rendered);
      expect(dropdown.closest("[data-osechi-shared-portal-node]"), "the portal node").not.toBe(
        null,
      );
      expect(rendered.root.contains(dropdown), "in the Box").toBe(false);
    },
  }),
  held({
    id: "Popover.portal.off",
    says: "withinPortal={false} renders the dropdown where it is written",
    about: "prop withinPortal",
    fixture: fixture("Box", {}, [opened()]),
    assert: async (rendered) => {
      await shows(rendered);
      expect(dropdownOf(rendered).parentElement, "its parent").toBe(rendered.root);
    },
  }),
  held({
    id: "Popover.portal.props",
    says: "the target of portalProps holds the dropdown",
    about: "prop portalProps",
    fixture: popover({ opened: false, withinPortal: true }),
    assert: async (rendered) => {
      const place = document.createElement("section");
      rendered.container.append(place);
      rendered.update({ portalProps: { target: place }, opened: true });
      await shows(rendered);
      expect(place.contains(dropdownOf(rendered)), "in the given element").toBe(true);
    },
  }),
];

const ends = {
  onEnterTransitionEnd: says("enter end"),
  onExitTransitionEnd: says("exit end"),
};

const transitions: readonly PopoverEntry[] = [
  held({
    id: "Popover.transition.default",
    says: "with transitionProps unset the dropdown grows in 150ms",
    about: "prop transitionProps",
    fixture: opened({ transitionProps: undefined }),
    assert: growsIn150ms,
  }),
  held({
    id: "Popover.transition.from-the-target",
    says: "with no transition given the dropdown grows from 90% of its size, 4 pixels nearer its target, out of the middle of the target's side, and is given 95% to leave to",
    about: "prop transitionProps",
    fixture: popover({ transitionProps: { duration: 60_000 } }),
    assert: async (rendered) => {
      rendered.root.click();
      await soon(() => {
        const dropdown = dropdownOf(rendered);
        expect(movesFrom(dropdown)).toBe("translateY(-4px) scale(0.9)");
        const [x, y] = getComputedStyle(dropdown).transformOrigin.split(" ").map(Number.parseFloat);
        const { offsetLeft } = dropdown;
        const target = rendered.root.getBoundingClientRect();
        expect(offsetLeft + (x ?? 0), "across").toBeCloseTo(target.x + target.width / 2, -0.5);
        expect(y, "above the dropdown").toBeLessThanOrEqual(0);
      });
      rendered.root.click();
      await soon(() =>
        expect(
          getComputedStyle(dropdownOf(rendered)).getPropertyValue("--layer-out-transform"),
        ).toBe("scale(0.95)"),
      );
    },
  }),
  held({
    id: "Popover.transition.rests-untransformed",
    says: "once it is in, the dropdown has no transform, so a fixed element inside it stands where the page puts it",
    about: "prop transitionProps",
    fixture: opened(),
    assert: async (rendered) => {
      await shows(rendered);
      await soon(() =>
        expect(getComputedStyle(dropdownOf(rendered)).transform, "at rest").toBe("none"),
      );
    },
  }),
  held({
    id: "Popover.transition.given",
    says: "transitionProps gives the dropdown its transition, durations and timing function",
    about: "prop transitionProps",
    fixture: opened({
      transitionProps: {
        transition: "scale",
        duration: 200,
        exitDuration: 300,
        timingFunction: "linear",
      },
    }),
    assert: async (rendered) => {
      await shows(rendered);
      const dropdown = dropdownOf(rendered);
      const style = getComputedStyle(dropdown);
      expect(style.transitionProperty).toBe("transform, opacity");
      expect(style.transitionDuration).toBe("0.2s");
      expect(style.transitionTimingFunction).toBe("linear");
      await soon(() => expect(style.opacity, "once it is in").toBe("1"));
      rendered.update({ opened: false });
      await soon(() => expect(style.transitionDuration, "as it leaves").toBe("0.3s"));
    },
  }),
  held({
    id: "Popover.transition.callbacks",
    says: "onEntered and onEnterTransitionEnd are called once the enter has run, and onExited and onExitTransitionEnd once the exit has",
    about: "prop onEnterTransitionEnd",
    fixture: popover({
      ...ends,
      transitionProps: { duration: 30, onEntered: says("entered"), onExited: says("exited") },
    }),
    assert: async (rendered) => {
      rendered.root.click();
      await soon(() => expect(heard).toEqual(["entered", "enter end"]));
      rendered.root.click();
      await soon(() => expect(heard).toEqual(["entered", "enter end", "exited", "exit end"]));
    },
  }),
  held({
    id: "Popover.transition.callback-only",
    says: "transitionProps with a callback alone keeps the default transition and its 150ms",
    about: "prop onExitTransitionEnd",
    fixture: opened({ transitionProps: { onExited: says("exited") } }),
    assert: growsIn150ms,
  }),
];

export const popoverBehaviour: readonly PopoverEntry[] = [
  ...states,
  ...dismissals,
  ...focusing,
  ...mounting,
  ...portals,
  ...transitions,
];
