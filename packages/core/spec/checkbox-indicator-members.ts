import { expect } from "vite-plus/test";
import { checkedIcon, dashOrTick, noViolationInAnyState } from "#/spec/checkbox-readings.ts";
import { inlineIndicatorEntries } from "#/spec/inline-control-members.ts";
import { entryOf, radiusRounds } from "#/spec/inline-control-readings.ts";
import { computed, radiusLengths, unbuilt } from "#/spec/fixtures.ts";
import type { Props, Rendered } from "#/spec/format.ts";
import { layoutStatuses } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite } from "#/spec/system-props.ts";

const indicator = (props: Props = {}) => unbuilt("CheckboxIndicator", props);

const ticked = (props: Props = {}) => indicator({ checked: true, ...props });

const inCard = (card: Props, props: Props = {}) =>
  unbuilt("CheckboxCard", { "aria-label": "Tokyo", ...card }, [
    unbuilt("CheckboxIndicator", props),
  ]);

const marksOf = (root: Element) => [root.hasAttribute("data-checked"), dashOrTick(root)];

const indicatorIn = ({ at }: Pick<Rendered, "at">) => at({ of: "CheckboxIndicator", part: "root" });

const entry = entryOf("Checkbox", "Indicator");

const suite = memberSuite({
  component: "CheckboxIndicator",
  id: (area) => `Checkbox.indicator.${area.replace(".", "-")}`,
  reference: {
    props: [],
    parts: ["root", "icon"],
    variables: ["--checkbox-indicator-size"],
    exports: [],
    polymorphic: false,
  },
  fixture: indicator,
  statuses: { ...layoutStatuses, "static classes": "holds" },
}).filter(({ id }) => id !== "Checkbox.indicator.variant-data");

const stateEntries: readonly MemberEntry[] = [
  entry("checked-data", {
    says: "checked writes data-checked and shows the tick, and false neither",
    fixture: ticked(),
    assert: ({ root, update }) => {
      expect(marksOf(root), "true").toEqual([true, "tick"]);
      update({ checked: false });
      expect(marksOf(root), "false").toEqual([false, "nothing"]);
    },
  }),
  entry("indeterminate-data", {
    says: "indeterminate writes data-checked and shows the dash, beside checked={false} too",
    fixture: indicator({ indeterminate: true }),
    assert: ({ root, update }) => {
      expect(marksOf(root), "alone").toEqual([true, "dash"]);
      update({ checked: false });
      expect(marksOf(root), "beside checked={false}").toEqual([true, "dash"]);
    },
  }),
  entry("card-state", {
    says: "in a Checkbox.Card it shows the tick when the card is checked, the dash when it is partly checked, and nothing otherwise",
    fixture: inCard({ checked: true }),
    assert: ({ at, update }) => {
      const marks = () => marksOf(indicatorIn({ at }));
      expect(marks(), "checked").toEqual([true, "tick"]);
      update({ indeterminate: true });
      expect(marks(), "partly checked").toEqual([true, "dash"]);
      update({ checked: false, indeterminate: false });
      expect(marks(), "neither").toEqual([false, "nothing"]);
    },
  }),
  entry("card-over", {
    says: "given checked or indeterminate it reads the card's checked no more, and takes the card's dash only while its own indeterminate is not given",
    fixture: inCard({ checked: true }, { checked: false }),
    assert: ({ at, update }) => {
      const marks = () => marksOf(indicatorIn({ at }));
      expect(marks(), "checked={false}").toEqual([false, "nothing"]);
      update({ checked: undefined, indeterminate: false }, 1);
      expect(marks(), "indeterminate={false}").toEqual([false, "nothing"]);
      update({ checked: true, indeterminate: undefined }, 1);
      update({ indeterminate: true });
      expect(marks(), "the card's dash").toEqual([true, "dash"]);
      update({ indeterminate: false }, 1);
      expect(marks(), "its own tick").toEqual([true, "tick"]);
    },
  }),
  entry("icon-given", {
    says: "icon is a component that is given indeterminate, and what it returns shows in place of the tick",
    fixture: ticked({ icon: checkedIcon }),
    assert: ({ root, update }) => {
      const custom = () => root.querySelector("[data-custom]")?.getAttribute("data-custom");
      expect(custom(), "checked").toBe("tick");
      expect(root.querySelectorAll("svg").length, "one icon").toBe(1);
      update({ indeterminate: true });
      expect(custom(), "partly checked").toBe("dash");
    },
  }),
];

const lookEntries: readonly MemberEntry[] = [
  entry("radius-scale", {
    says: "radius rounds it by a step of the scale or a length, and with none it has the md step's corners",
    fixture: indicator(),
    assert: ({ root, update }) => {
      const corner = () => computed(root, "border-top-left-radius");
      expect(corner(), "no radius").toBe(radiusLengths.md);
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
  ...inlineIndicatorEntries({ component: "Checkbox", indicator }),
];
