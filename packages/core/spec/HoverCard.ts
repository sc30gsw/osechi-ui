import { expect } from "vite-plus/test";
import { computed, givesBackItsEntry, staticOf, testColours } from "#/spec/fixtures.ts";
import type { FunctionSpec, Props } from "#/spec/format.ts";
import { hoverCardBehaviour } from "#/spec/hover-card-behaviour.ts";
import { hoverCardMembers } from "#/spec/hover-card-members.ts";
import {
  cardOf,
  hoverCard,
  type HoverCardEntry,
  hoverCardReference as reference,
  openCard,
  opensUnderThePointer,
  shows,
} from "#/spec/hover-card-reference.ts";
import { soon } from "#/spec/popover-reference.ts";
import { pointerLeaves } from "#/spec/tooltip-reference.ts";

const { salmon, olive } = testColours;
const { parts } = reference;
const members = ["Target", "Dropdown", "Group"] as const;

const eachPart = (value: (part: string) => unknown) =>
  Object.fromEntries(parts.map((part) => [part, value(part)]));

const whole = (props: Props = {}) => openCard({ withArrow: true, withOverlay: true, ...props });

const holds = (entry: Omit<HoverCardEntry, "status">): HoverCardEntry => ({
  ...entry,
  status: "holds",
});

const said = (element: HTMLElement) =>
  element
    .getAttributeNames()
    .filter((name) => /^(id|role|aria-.*)$/.test(name))
    .toSorted();

const accessible: readonly HoverCardEntry[] = [
  holds({
    id: "HoverCard.aria.dialog",
    says: "the card is a dialog that its target names and opens, with aria-haspopup, aria-expanded and, while it is open, aria-controls",
    about: "prop role",
    fixture: hoverCard({ id: "person" }),
    assert: async (rendered) => {
      const { root } = rendered;
      expect(root.id).toBe("person");
      expect(root.getAttribute("aria-haspopup")).toBe("dialog");
      expect(root.getAttribute("aria-expanded")).toBe("false");
      expect(root.hasAttribute("aria-controls")).toBe(false);
      await opensUnderThePointer(rendered);
      const card = cardOf(rendered);
      expect(card.id).toBe("person-dropdown");
      expect(card.getAttribute("role")).toBe("dialog");
      expect(card.getAttribute("aria-labelledby")).toBe("person");
      expect(root.getAttribute("aria-expanded")).toBe("true");
      expect(root.getAttribute("aria-controls")).toBe(card.id);
    },
  }),
  holds({
    id: "HoverCard.aria.tooltip",
    says: 'role="tooltip" makes the card a tooltip that describes its target while it is open, with none of the attributes of a dialog',
    about: "prop role",
    fixture: hoverCard({ id: "person", role: "tooltip" }),
    assert: async (rendered) => {
      const { root } = rendered;
      expect(said(root)).toEqual([]);
      await opensUnderThePointer(rendered);
      const card = cardOf(rendered);
      expect(card.id).toBe("person-dropdown");
      expect(card.getAttribute("role")).toBe("tooltip");
      await soon(() => expect(root.getAttribute("aria-describedby")).toBe(card.id));
      pointerLeaves(root);
      await shows(rendered, false);
      expect(said(root)).toEqual([]);
    },
  }),
  holds({
    id: "HoverCard.aria.without-roles",
    says: "withRoles={false} leaves no id, role or ARIA attribute on the target and the card",
    about: "prop withRoles",
    fixture: openCard({ withRoles: false }),
    assert: async (rendered) => {
      await soon(() => expect(said(rendered.root), "the target").toEqual([]));
      expect(said(cardOf(rendered)), "the card").toEqual([]);
    },
  }),
  holds({
    id: "HoverCard.aria.axe",
    says: "axe finds nothing on an open card and its target",
    about: "every part",
    fixture: whole(),
    assert: async (rendered) => {
      await shows(rendered);
      expect(await rendered.axe()).toEqual([]);
    },
  }),
];

const styled: readonly HoverCardEntry[] = [
  holds({
    id: "HoverCard.styles.every-part",
    says: "classes, styles and attributes of HoverCard reach every part it names",
    about: "every part",
    fixture: whole({
      classes: eachPart((part) => `own-${part}`),
      styles: eachPart(() => ({ "outline-color": salmon })),
      attributes: eachPart((part) => ({ "data-own": part })),
    }),
    assert: async ({ all, at }) => {
      await soon(() => expect(all({ part: "overlay" })).toHaveLength(1));
      const heldBy = (part: (typeof parts)[number]) => {
        const element = at({ part });
        return {
          class: [...element.classList].find((name) => name.startsWith("own-")),
          outline: computed(element, "outline-color"),
          attribute: element.dataset.own,
        };
      };
      expect(parts.map(heldBy)).toEqual(
        parts.map((part) => ({ class: `own-${part}`, outline: salmon, attribute: part })),
      );
    },
  }),
  holds({
    id: "HoverCard.theme.entry",
    says: "the theme's entry gives HoverCard its default props, classes and styles, under those it is given",
    about: "every part",
    fixture: {
      ...openCard({ styles: { dropdown: { "outline-color": salmon } } }),
      provider: {
        unbuilt: {
          theme: {
            components: {
              HoverCard: {
                defaultProps: { zIndex: 20 },
                classes: { dropdown: "theme-card" },
                styles: { dropdown: { "outline-color": olive, "text-align": "end" } },
              },
            },
          },
        },
      },
    },
    assert: (rendered) => {
      const card = cardOf(rendered);
      expect(computed(card, "z-index")).toBe("20");
      expect(card.classList).toContain("theme-card");
      expect(computed(card, "outline-color")).toBe(salmon);
      expect(computed(card, "text-align")).toBe("end");
    },
  }),
  holds({
    id: "HoverCard.unstyled.card",
    says: "unstyled takes the look off the card",
    about: "every part",
    fixture: openCard({ unstyled: true }),
    assert: (rendered) => {
      expect(computed(cardOf(rendered), "box-shadow")).toBe("none");
      expect(computed(cardOf(rendered), "padding-top")).toBe("0px");
    },
  }),
  holds({
    id: "HoverCard.look.settings",
    says: "width, radius, shadow and zIndex reach the card",
    about: "prop width",
    fixture: openCard({
      width: 210,
      radius: 3,
      shadow: "rgb(1, 2, 3) 1px 2px 3px 0px",
      zIndex: 20,
    }),
    assert: (rendered) => {
      const card = cardOf(rendered);
      expect(computed(card, "width")).toBe("210px");
      expect(computed(card, "border-top-left-radius")).toBe("3px");
      expect(computed(card, "box-shadow")).toBe("rgb(1, 2, 3) 1px 2px 3px 0px");
      expect(computed(card, "z-index")).toBe("20");
    },
  }),
];

const statics: readonly HoverCardEntry[] = [
  holds({
    id: "HoverCard.statics.members",
    says: "each member of HoverCard is the exported part",
    about: "shared static classes",
    fixture: hoverCard(),
    assert: ({ exports }) => {
      for (const name of members) {
        expect(staticOf(exports, "HoverCard", name), name).toBe(exports[`HoverCard${name}`]);
      }
    },
  }),
  holds({
    id: "HoverCard.statics.classes",
    says: "HoverCard.classes maps each part to its stable class",
    about: "shared static classes",
    fixture: hoverCard(),
    assert: ({ exports, classOf }) => {
      expect(staticOf(exports, "HoverCard", "classes")).toEqual(
        eachPart((part) => classOf({ part })),
      );
    },
  }),
  holds({
    id: "HoverCard.statics.extend-with-props",
    says: "HoverCard.extend gives back the entry it is given, and HoverCard.withProps gives a component whose unset props are the ones it fixes",
    about: "shared extend and withProps",
    fixture: { ...openCard({ zIndex: 3 }), withProps: { zIndex: 7, radius: 5 } },
    assert: (rendered) => {
      givesBackItsEntry(rendered.exports, "HoverCard");
      expect(computed(cardOf(rendered), "z-index"), "its own").toBe("3");
      expect(computed(cardOf(rendered), "border-top-left-radius"), "a fixed one").toBe("5px");
    },
  }),
  {
    id: "HoverCard.statics.vars-resolver",
    says: "HoverCard.varsResolver is a function",
    about: "shared static varsResolver",
    fixture: hoverCard(),
    assert: ({ exports }) => {
      expect(typeof staticOf(exports, "HoverCard", "varsResolver"), "static varsResolver").toBe(
        "function",
      );
    },
    status: {
      until: "foundations 20",
      fails: "static varsResolver: expected 'undefined' to be 'function' // Object.is equality",
    },
  },
];

export const hoverCardSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [...hoverCardBehaviour, ...accessible, ...styled, ...statics, ...hoverCardMembers],
};
