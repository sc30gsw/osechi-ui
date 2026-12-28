import { expect } from "vite-plus/test";
import { staticOf } from "#/spec/fixtures.ts";
import type { FunctionSpec, Props } from "#/spec/format.ts";
import { expectStyleProps, layoutStatuses, sharedSuite, stylePropCases } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";
import { tooltipBehaviour } from "#/spec/tooltip-behaviour.ts";
import { tooltipPlacement } from "#/spec/tooltip-placement.ts";
import {
  shownTooltip,
  shows,
  type TooltipEntry,
  tooltipReference as reference,
} from "#/spec/tooltip-reference.ts";

const { "mod over the component's data attributes": _, ...others } = layoutStatuses;
const statuses = { ...others, "static classes": "holds" } as const;

const whole = (props: Props = {}) => shownTooltip({ withArrow: true, ...props });

const placedByTheTarget: ReadonlySet<string | undefined> = new Set([
  "Tooltip.root.ref",
  "Tooltip.style-props.margins",
  "Tooltip.style-props.position",
]);

const own: readonly TooltipEntry[] = [
  {
    id: "Tooltip.style-props.position",
    says: "the style props flex and display each change their properties on the root, which take back their values when the prop is taken away",
    about: "part root",
    fixture: whole(),
    assert: (rendered) =>
      expectStyleProps(
        rendered,
        stylePropCases.filter(([prop]) => prop === "flex" || prop === "display"),
      ),
    status: "holds",
  },
  {
    id: "Tooltip.statics.members",
    says: "Tooltip.Group and Tooltip.Floating are the exported TooltipGroup and TooltipFloating",
    about: "export TooltipFloating",
    fixture: whole(),
    assert: ({ exports }) => {
      expect(staticOf(exports, "Tooltip", "Group")).toBe(exports["TooltipGroup"]);
      expect(staticOf(exports, "Tooltip", "Floating")).toBe(exports["TooltipFloating"]);
    },
    status: "holds",
  },
  {
    id: "Tooltip.group.statics",
    says: "TooltipGroup.extend gives back the entry it is given, and TooltipGroup.withProps is a function",
    about: "export TooltipGroup",
    fixture: whole(),
    assert: ({ exports }) => {
      const { extend, withProps } = Object(exports["TooltipGroup"]);
      const entry = { defaultProps: { openDelay: 500 } };
      expect(Reflect.apply(extend, undefined, [entry])).toBe(entry);
      expect(typeof withProps).toBe("function");
    },
    status: "holds",
  },
  {
    id: "Tooltip.aria.axe",
    says: "axe finds nothing on a shown tooltip and its target",
    about: "every part",
    fixture: whole(),
    assert: async (rendered) => {
      await shows(rendered);
      expect(await rendered.axe()).toEqual([]);
    },
    status: "holds",
  },
];

export const tooltipSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Tooltip",
      reference,
      fixture: whole,
      statuses,
    }),
    ...rootPromises<typeof reference>("Tooltip", whole).filter(
      ({ id }) => !placedByTheTarget.has(id),
    ),
    ...tooltipBehaviour,
    ...tooltipPlacement,
    ...own,
  ],
};
