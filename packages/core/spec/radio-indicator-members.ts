import { expect } from "vite-plus/test";
import { customIcon, dotIn, noViolationInAnyState } from "#/spec/radio-readings.ts";
import { inlineIndicatorEntries } from "#/spec/inline-control-members.ts";
import { entryOf, radiusRounds, sizes } from "#/spec/inline-control-readings.ts";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type { Props, Rendered } from "#/spec/format.ts";
import { layoutStatuses } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite } from "#/spec/system-props.ts";

const indicator = (props: Props = {}) => unbuilt("RadioIndicator", props);

const chosen = (props: Props = {}) => indicator({ checked: true, ...props });

const inCard = (card: Props, props: Props = {}) =>
  unbuilt("RadioCard", { "aria-label": "Tokyo", ...card }, [unbuilt("RadioIndicator", props)]);

const marksOf = (root: Element) => [root.hasAttribute("data-checked"), dotIn(root)];

const indicatorIn = ({ at }: Pick<Rendered, "at">) => at({ of: "RadioIndicator", part: "root" });

const entry = entryOf("Radio", "Indicator");

const suite = memberSuite({
  component: "RadioIndicator",
  id: (area) => `Radio.indicator.${area.replace(".", "-")}`,
  reference: {
    props: [],
    parts: ["root", "icon"],
    variables: ["--radio-indicator-size"],
    exports: [],
    polymorphic: false,
  },
  fixture: indicator,
  statuses: { ...layoutStatuses, "static classes": "holds" },
}).filter(({ id }) => id !== "Radio.indicator.variant-data");

const stateEntries: readonly MemberEntry[] = [
  entry("checked-data", {
    says: "checked writes data-checked and shows the dot, and false neither",
    fixture: chosen(),
    assert: ({ root, update }) => {
      expect(marksOf(root), "true").toEqual([true, "dot"]);
      update({ checked: false });
      expect(marksOf(root), "false").toEqual([false, "nothing"]);
    },
  }),
  entry("card-state", {
    says: "in a Radio.Card it shows the dot when the card is chosen, unless its own checked is given",
    fixture: inCard({ checked: true }),
    assert: ({ at, update }) => {
      const marks = () => marksOf(indicatorIn({ at }));
      expect(marks(), "chosen").toEqual([true, "dot"]);
      update({ checked: false }, 1);
      expect(marks(), "its own checked={false}").toEqual([false, "nothing"]);
      update({ checked: undefined }, 1);
      update({ checked: false });
      expect(marks(), "not chosen").toEqual([false, "nothing"]);
    },
  }),
  entry("icon-given", {
    says: "icon is a component, and what it returns shows in place of the dot",
    fixture: chosen({ icon: customIcon }),
    assert: ({ root }) => {
      expect(root.querySelectorAll("[data-custom]").length, "the given icon").toBe(1);
      expect(root.querySelectorAll("svg").length, "one icon").toBe(1);
    },
  }),
];

const lookEntries: readonly MemberEntry[] = [
  entry("radius-scale", {
    says: "radius rounds it by a step of the scale or a length, and with none it is a full circle, whatever the theme's defaultRadius is",
    fixture: { ...indicator(), provider: { unbuilt: { theme: { defaultRadius: "xs" } } } },
    assert: ({ root, update }) => {
      const corner = () => computed(root, "border-top-left-radius");
      expect(corner(), "no radius").toBe(sizes.sm);
      radiusRounds(root, update);
    },
  }),
  entry("accessibility-axe", {
    says: "it has no role and no accessibility violation in any state",
    fixture: indicator(),
    assert: async ({ root, axe, update }) => {
      expect(root.hasAttribute("role"), "role").toBe(false);
      await noViolationInAnyState({ axe, update });
    },
  }),
];

export const indicatorEntries: readonly MemberEntry[] = [
  ...suite,
  ...stateEntries,
  ...lookEntries,
  ...inlineIndicatorEntries({ component: "Radio", indicator }),
];
