import type { ComponentProps, JSX } from "@solidjs/web";
import { createMemo, For, omit, Show } from "solid-js";
import { getThemeColor } from "#/src/color-functions.ts";
import type { OsechiColor } from "#/src/colors.ts";
import { createBehaviour, progress } from "#/src/headless.ts";
import type { Look } from "#/src/joined-look.ts";
import type { GivenToPart } from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { percentOf } from "#/src/ring-arcs.ts";
import { useTheme } from "#/src/theme-context.ts";
import { TooltipFloating } from "#/src/TooltipFloating.tsx";

export const whatTheRingWrites = {
  slot: "root",
  ours: ["aria-labelledby", "data-complete", "data-progressing", "data-slot"],
  sdkStyle: () => ({}),
} as const;

type DrawnByTheRing =
  | "class"
  | "children"
  | "color"
  | "cx"
  | "cy"
  | "fill"
  | "pathLength"
  | "r"
  | "stroke"
  | "stroke-dasharray"
  | "stroke-dashoffset"
  | "stroke-linecap"
  | "stroke-width"
  | "style";

/** @public */
export type RingProgressSection = Omit<ComponentProps<"circle">, DrawnByTheRing> & {
  readonly [attribute: `data-${string}`]: string | number | boolean | undefined;
} & {
  /** The share of the ring it fills, from 0 to 100. */
  value: number;
  /** A palette, a palette's shade or any CSS colour. */
  color: OsechiColor;
  /** Shown beside the pointer while it is over the section. Say anything that matters in the page too: no key and no finger opens it. */
  tooltip?: JSX.Element;
};

type RingSectionProps = {
  readonly section: RingProgressSection;
  readonly arcs: readonly ComponentProps<"circle">[];
  readonly withAria: boolean;
  readonly part: (name: "curve", given: GivenToPart) => Look;
};

export function RingSection(props: RingSectionProps) {
  const theme = useTheme();
  const behaviour = createBehaviour(
    progress,
    () => ({ value: percentOf(props.section.value), getValueLabel: (read) => `${read}%` }),
    () => props.withAria,
  );
  const curve = behaviour
    .bind(
      {
        root: {},
        part: (name: "curve") =>
          props.part(name, () => ({
            style: { "--rp-curve-color": getThemeColor(props.section.color, theme()) },
          })),
      },
      { curve: whatTheRingWrites },
    )
    .part("curve");
  const given = createMemo(() => {
    const own = omit(props.section, "color", "tooltip", "value");
    return props.withAria || own.role !== undefined
      ? own
      : omit(own, "aria-label", "aria-labelledby");
  });
  const arcs = () => (
    <g>
      <For each={props.arcs} keyed={false}>
        {(arc) => <circle {...arc()} {...curve} {...given()} />}
      </For>
    </g>
  );
  return (
    <Show when={rendersSomething(props.section.tooltip)} fallback={arcs()}>
      <TooltipFloating label={props.section.tooltip} withinPortal>
        {arcs()}
      </TooltipFloating>
    </Show>
  );
}
