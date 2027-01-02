import { expect } from "vite-plus/test";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type { Props, Rendered } from "#/spec/format.ts";
import {
  cardOf,
  hoverCard,
  type HoverCardEntry,
  openCard,
  opensUnderThePointer,
  showsCard,
} from "#/spec/hover-card-reference.ts";
import { boxOf, near, soon } from "#/spec/tooltip-reference.ts";

const holds = (entry: Omit<HoverCardEntry, "status">): HoverCardEntry => ({
  ...entry,
  status: "holds",
});

const shadow = "rgb(1, 2, 3) 1px 2px 3px 0px";

const looks = [
  { about: "prop width", given: { width: 210 }, property: "width", value: "210px" },
  { about: "prop radius", given: { radius: 3 }, property: "border-top-left-radius", value: "3px" },
  { about: "prop shadow", given: { shadow }, property: "box-shadow", value: shadow },
  { about: "prop zIndex", given: { zIndex: 20 }, property: "z-index", value: "20" },
] as const;

const look: readonly HoverCardEntry[] = looks.map(({ about, given, property, value }) =>
  holds({
    id: `HoverCard.look.${property}`,
    says: `${about.slice("prop ".length)} reaches the card`,
    about,
    fixture: openCard(given),
    assert: (rendered) => expect(computed(cardOf(rendered), property)).toBe(value),
  }),
);

const arrowsIn = ({ all }: Rendered) => all({ part: "arrow" });
const overlaysIn = ({ all }: Rendered) => all({ part: "overlay" });
const cardsIn = ({ all }: Rendered) => all({ of: "HoverCardDropdown", part: "root" });

const placed: readonly HoverCardEntry[] = [
  holds({
    id: "HoverCard.place.position",
    says: "position puts the card on a side of its target, below unless given",
    about: "prop position",
    fixture: openCard(),
    assert: async (rendered) => {
      const card = () => boxOf(cardOf(rendered));
      const target = () => boxOf(rendered.root);
      await soon(() => expect(card().top).toBeGreaterThan(target().bottom));
      rendered.update({ position: "right" });
      await soon(() => expect(card().left).toBeGreaterThan(target().right));
      expect(cardOf(rendered).dataset["position"]).toBe("right");
    },
  }),
  holds({
    id: "HoverCard.place.offset",
    says: "offset is the gap between the target and the card, 8 pixels unless given",
    about: "prop offset",
    fixture: openCard(),
    assert: async (rendered) => {
      const gap = () => boxOf(cardOf(rendered)).top - boxOf(rendered.root).bottom;
      await soon(() => expect(gap()).toEqual(near(8)));
      rendered.update({ offset: 30 });
      await soon(() => expect(gap()).toEqual(near(30)));
    },
  }),
  holds({
    id: "HoverCard.arrow.shown",
    says: "withArrow draws an arrow on the card, and without it there is none",
    about: "prop withArrow",
    fixture: openCard(),
    assert: async (rendered) => {
      expect(arrowsIn(rendered)).toHaveLength(0);
      rendered.update({ withArrow: true });
      await soon(() => expect(arrowsIn(rendered)).toHaveLength(1));
    },
  }),
];

const around: readonly HoverCardEntry[] = [
  holds({
    id: "HoverCard.overlay.shown",
    says: "withOverlay lays an overlay under the open card, and without it there is none",
    about: "prop withOverlay",
    fixture: openCard(),
    assert: async (rendered) => {
      expect(overlaysIn(rendered)).toHaveLength(0);
      rendered.update({ withOverlay: true });
      await soon(() => expect(overlaysIn(rendered)).toHaveLength(1));
    },
  }),
  holds({
    id: "HoverCard.overlay.props",
    says: "overlayProps reach the overlay",
    about: "prop overlayProps",
    fixture: openCard({ withOverlay: true, overlayProps: { "data-veil": "thin" } }),
    assert: async (rendered) => {
      await soon(() => expect(overlaysIn(rendered)[0]?.dataset["veil"]).toBe("thin"));
    },
  }),
];

const mounted: readonly HoverCardEntry[] = [
  holds({
    id: "HoverCard.keep-mounted.closed",
    says: "a closed card is not in the page, and with keepMounted it is there and hidden",
    about: "prop keepMounted",
    fixture: hoverCard(),
    assert: async (rendered) => {
      expect(cardsIn(rendered)).toHaveLength(0);
      rendered.update({ keepMounted: true });
      await soon(() => expect(cardsIn(rendered)).toHaveLength(1));
      expect(cardOf(rendered).checkVisibility()).toBe(false);
    },
  }),
  holds({
    id: "HoverCard.portal.default",
    says: "with withinPortal unset the card is in the portal node that the page shares",
    about: "prop withinPortal",
    fixture: unbuilt("Box", {}, [openCard({ withinPortal: undefined })]),
    assert: async (rendered) => {
      await showsCard(rendered);
      expect(cardOf(rendered).closest("[data-osechi-shared-portal-node]")).not.toBe(null);
      expect(rendered.root.contains(cardOf(rendered))).toBe(false);
    },
  }),
  holds({
    id: "HoverCard.portal.off",
    says: "withinPortal={false} draws the card where it is written",
    about: "prop withinPortal",
    fixture: unbuilt("Box", {}, [openCard()]),
    assert: async (rendered) => {
      await showsCard(rendered);
      expect(cardOf(rendered).parentElement).toBe(rendered.root);
    },
  }),
  holds({
    id: "HoverCard.portal.props",
    says: "the target of portalProps holds the card",
    about: "prop portalProps",
    fixture: hoverCard({ withinPortal: true }),
    assert: async (rendered) => {
      const place = document.createElement("section");
      rendered.container.append(place);
      rendered.update({ portalProps: { target: place } });
      await opensUnderThePointer(rendered);
      expect(place.contains(cardOf(rendered))).toBe(true);
    },
  }),
  holds({
    id: "HoverCard.transition.duration",
    says: "transitionProps give the card its motion, which is none with a duration of 0",
    about: "prop transitionProps",
    fixture: openCard({ transitionProps: { transition: "fade", duration: 0 } }),
    assert: async (rendered) => {
      const motion = () => computed(cardOf(rendered), "transition-duration");
      await showsCard(rendered);
      expect(motion()).toMatch(/^0s/);
      rendered.update({ transitionProps: { transition: "fade", duration: 500 } });
      await soon(() => expect(motion()).toMatch(/^0\.5s/));
    },
  }),
];

const twoLinks = ["First", "Last"].map((name) =>
  unbuilt("Box", { component: "button", type: "button" }, name),
);

const trapped: Props = { trapFocus: true, initiallyOpened: true };

const inside: readonly HoverCardEntry[] = [
  holds({
    id: "HoverCard.focus.trap",
    says: "trapFocus moves the focus into the card as it opens",
    about: "prop trapFocus",
    fixture: hoverCard(trapped, {}, twoLinks),
    assert: async (rendered) => {
      await soon(() => expect(cardOf(rendered).contains(document.activeElement)).toBe(true));
    },
  }),
  holds({
    id: "HoverCard.parts.id",
    says: "id names the target, and the card from it",
    about: "prop id",
    fixture: openCard({ id: "person" }),
    assert: (rendered) => {
      expect(rendered.root.id).toBe("person");
      expect(cardOf(rendered).id).toBe("person-dropdown");
    },
  }),
  holds({
    id: "HoverCard.parts.children",
    says: "the children are drawn while the card is closed: the target is in the page and the card is not",
    about: "prop children",
    fixture: hoverCard(),
    assert: async (rendered) => {
      expect(rendered.root.textContent).toBe("Hana");
      await showsCard(rendered, false);
    },
  }),
  holds({
    id: "HoverCard.parts.target",
    says: "HoverCard.Target draws no element of its own: its child is the target",
    about: "export HoverCardTarget",
    fixture: hoverCard(),
    assert: async (rendered) => {
      expect(rendered.root.tagName).toBe("BUTTON");
      await opensUnderThePointer(rendered);
    },
  }),
  holds({
    id: "HoverCard.parts.dropdown",
    says: "HoverCard.Dropdown holds the content of the card",
    about: "export HoverCardDropdown",
    fixture: openCard(),
    assert: (rendered) => expect(cardOf(rendered).textContent).toBe("Follow"),
  }),
];

export const hoverCardSettings: readonly HoverCardEntry[] = [
  ...look,
  ...placed,
  ...around,
  ...mounted,
  ...inside,
];
