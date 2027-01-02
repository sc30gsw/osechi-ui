import { expect } from "vite-plus/test";
import { atRest, unbuilt } from "#/spec/fixtures.ts";
import type { Rendered } from "#/spec/format.ts";
import {
  cardOf,
  hoverCard,
  type HoverCardEntry,
  openCard,
  openCards,
  opensUnderThePointer,
  showsCard,
  staysClosed,
  staysOpen,
} from "#/spec/hover-card-reference.ts";
import { escape, press } from "#/spec/modal-actions.ts";
import { pointerEnters, pointerLeaves, soon } from "#/spec/tooltip-reference.ts";

const heard: string[] = [];

const says = (what: string) => () => void heard.push(what);

const listeners = {
  onOpen: says("open"),
  onClose: says("close"),
  onDismiss: says("dismiss"),
};

const holds = (entry: Omit<HoverCardEntry, "status">): HoverCardEntry => ({
  ...entry,
  assert: async (rendered) => {
    heard.length = 0;
    await entry.assert(rendered);
  },
  status: "holds",
});

const longWait = 600_000;

const pressOutside = () => press(document.documentElement);

const buttonIn = (rendered: Rendered) => {
  const button = cardOf(rendered).querySelector("button");
  if (button === null) throw new Error("The card has no button.");
  return button;
};

const opening: readonly HoverCardEntry[] = [
  holds({
    id: "HoverCard.state.pointer",
    says: "a pointer on the target opens the card and one that leaves closes it, and each calls its callback once",
    about: "prop onOpen",
    fixture: hoverCard(listeners),
    assert: async (rendered) => {
      await opensUnderThePointer(rendered);
      pointerLeaves(rendered.root);
      await showsCard(rendered, false);
      expect(heard).toEqual(["open", "close"]);
    },
  }),
  holds({
    id: "HoverCard.state.initially-opened",
    says: "initiallyOpened showsCard the card at first with no call, and Escape closes it",
    about: "prop initiallyOpened",
    fixture: openCard({ onOpen: listeners.onOpen }),
    assert: async (rendered) => {
      await showsCard(rendered);
      expect(heard).toEqual([]);
      escape();
      await showsCard(rendered, false);
    },
  }),
  holds({
    id: "HoverCard.state.disabled",
    says: "disabled showsCard no card",
    about: "prop disabled",
    fixture: hoverCard({ disabled: true }),
    assert: async (rendered) => {
      pointerEnters(rendered.root);
      await staysClosed(rendered);
    },
  }),
  holds({
    id: "HoverCard.delay.open",
    says: "openDelay is the wait of the pointer, 0 unless given",
    about: "prop openDelay",
    fixture: hoverCard({ openDelay: longWait }),
    assert: async (rendered) => {
      pointerEnters(rendered.root);
      await staysClosed(rendered);
      pointerLeaves(rendered.root);
      rendered.update({ openDelay: undefined });
      await opensUnderThePointer(rendered);
    },
  }),
  holds({
    id: "HoverCard.delay.close",
    says: "closeDelay is the wait after the pointer left",
    about: "prop closeDelay",
    fixture: hoverCard({ closeDelay: longWait }),
    assert: async (rendered) => {
      await opensUnderThePointer(rendered);
      pointerLeaves(rendered.root);
      await staysOpen(rendered);
      rendered.update({ closeDelay: 0 });
      pointerEnters(rendered.root);
      pointerLeaves(rendered.root);
      await showsCard(rendered, false);
    },
  }),
  holds({
    id: "HoverCard.events.given",
    says: "events says what opens the card, and one that it leaves out keeps its default: a mouse and the keyboard do, a touch does not",
    about: "prop events",
    fixture: hoverCard({ events: { hover: false } }),
    assert: async (rendered) => {
      const { root, update } = rendered;
      pointerEnters(root);
      await staysClosed(rendered);
      root.focus({ focusVisible: true });
      await showsCard(rendered);
      root.blur();
      await showsCard(rendered, false);
      update({ events: { focus: false } });
      root.focus({ focusVisible: true });
      pointerEnters(root, "touch");
      await staysClosed(rendered);
      update({ events: { focus: false, touch: true }, openDelay: longWait });
      await opensUnderThePointer(rendered, "touch");
    },
  }),
  holds({
    id: "HoverCard.interactive.way",
    says: "interactive keeps the card while the pointer is between the target and it, and without it that closes the card",
    about: "prop interactive",
    fixture: hoverCard({ interactive: true, offset: 40 }),
    assert: async (rendered) => {
      const { root, update } = rendered;
      const goesDown = () => {
        const { left, bottom } = root.getBoundingClientRect();
        root.dispatchEvent(
          new MouseEvent("mouseleave", { clientX: left + 50, clientY: bottom + 20 }),
        );
      };
      await opensUnderThePointer(rendered);
      await atRest();
      goesDown();
      await staysOpen(rendered);
      update({ interactive: false });
      pointerEnters(root);
      goesDown();
      await showsCard(rendered, false);
    },
  }),
];

const closing: readonly HoverCardEntry[] = [
  holds({
    id: "HoverCard.dismiss.escape",
    says: "Escape on the page closes the card and calls onDismiss once, and closeOnEscape={false} keeps it",
    about: "prop closeOnEscape",
    fixture: openCard({ closeOnEscape: false, onDismiss: listeners.onDismiss }),
    assert: async (rendered) => {
      await showsCard(rendered);
      escape();
      await staysOpen(rendered);
      rendered.update({ closeOnEscape: undefined });
      escape();
      await showsCard(rendered, false);
      expect(heard).toEqual(["dismiss"]);
    },
  }),
  holds({
    id: "HoverCard.dismiss.outside",
    says: "a press outside closes the card and calls onDismiss once, one in the card does not, and closeOnClickOutside={false} keeps it",
    about: "prop closeOnClickOutside",
    fixture: openCard({ closeOnClickOutside: false, onDismiss: listeners.onDismiss }),
    assert: async (rendered) => {
      await showsCard(rendered);
      pressOutside();
      await staysOpen(rendered);
      rendered.update({ closeOnClickOutside: undefined });
      press(buttonIn(rendered));
      await staysOpen(rendered);
      pressOutside();
      await showsCard(rendered, false);
      expect(heard).toEqual(["dismiss"]);
    },
  }),
  holds({
    id: "HoverCard.dismiss.left",
    says: "a card that closes as the pointer leaves calls no onDismiss",
    about: "prop onDismiss",
    fixture: hoverCard({ onDismiss: listeners.onDismiss }),
    assert: async (rendered) => {
      await opensUnderThePointer(rendered);
      pointerLeaves(rendered.root);
      await showsCard(rendered, false);
      pressOutside();
      expect(heard).toEqual([]);
    },
  }),
  holds({
    id: "HoverCard.focus.holds",
    says: "a card whose target or content has the focus from the keyboard stays as the pointer leaves, and closes as the focus leaves both",
    about: "prop onClose",
    fixture: hoverCard({ onClose: listeners.onClose }),
    assert: async (rendered) => {
      const { root } = rendered;
      root.focus({ focusVisible: true });
      await showsCard(rendered);
      pointerEnters(root);
      pointerLeaves(root);
      await staysOpen(rendered);
      buttonIn(rendered).focus({ focusVisible: true });
      await staysOpen(rendered);
      buttonIn(rendered).blur();
      await showsCard(rendered, false);
      expect(heard).toEqual(["close"]);
    },
  }),
  holds({
    id: "HoverCard.focus.return",
    says: "returnFocus gives the focus back as the card closes, and does nothing while events.focus is on",
    about: "prop returnFocus",
    fixture: hoverCard({ returnFocus: true, events: { focus: false } }),
    assert: async (rendered) => {
      const { root } = rendered;
      root.focus();
      await opensUnderThePointer(rendered);
      buttonIn(rendered).focus();
      pointerLeaves(root);
      await showsCard(rendered, false);
      await soon(() => expect(document.activeElement).toBe(root));
    },
  }),
];

const grouped: readonly HoverCardEntry[] = [
  holds({
    id: "HoverCard.group.delays",
    says: "a HoverCard.Group gives its cards its own delays, 0 unless given, and has one of them open at a time",
    about: "export HoverCardGroup",
    fixture: unbuilt("Box", {}, [
      unbuilt("HoverCardGroup", {}, [
        hoverCard({ openDelay: longWait, closeDelay: longWait }, { left: 20 }),
        hoverCard({ openDelay: longWait, closeDelay: longWait }, { name: "Ren", left: 200 }),
      ]),
    ]),
    assert: async (rendered) => {
      const [hana, ren] = ["Hana", "Ren"].map((name) =>
        [...rendered.root.querySelectorAll("button")].find((each) => each.textContent === name),
      );
      if (hana === undefined || ren === undefined) throw new Error("A target is missing.");
      pointerEnters(hana);
      await showsCard(rendered);
      expect(hana.getAttribute("aria-expanded")).toBe("true");
      pointerEnters(ren);
      await soon(() => expect(ren.getAttribute("aria-expanded")).toBe("true"));
      await soon(() => expect(openCards(rendered)).toHaveLength(1));
      pointerLeaves(ren);
      await showsCard(rendered, false);
    },
  }),
];

export const hoverCardBehaviour: readonly HoverCardEntry[] = [...opening, ...closing, ...grouped];
