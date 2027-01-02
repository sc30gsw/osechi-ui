import { createCountdown } from "@osechi/primitives";
import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createSignal, onSettled, Show } from "solid-js";
import type { OsechiColor } from "#/src/colors.ts";
import { countdownText, showsFractions } from "#/src/countdown-text.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClassesLike } from "#/src/stable-class.ts";
import { statClasses } from "#/src/stat-classes.ts";
import { Stat } from "#/src/Stat.tsx";
import type { StatSize } from "#/src/stat-size.ts";
import type { StatPart } from "#/src/stat-context.ts";
import type { VarsResolver } from "#/src/vars-resolver.ts";

const styles = stylex.create({
  root: {},
});

export type StatCountdownProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The moment it counts down to: a `Date`, or milliseconds since 1970. A new moment starts the countdown again. An invalid one shows zeros and calls nothing. */
    value?: Date | number;
    /** How the time left is written: `D`, `H`, `m` and `s`, each repeated for its fewest digits, and `S` for tenths, `SS` for hundredths and `SSS` for thousandths of a second. Each of `D` to `s` holds the larger ones left out before it, so that `mm:ss` writes 62 minutes as `62:00`, and `S` holds only the part of a second. Without `S` the time is rounded up to the smallest unit. Text in square brackets stays as it is. */
    format?: string;
    /** Called once when the moment comes, and at once when a `value` is already past, unless it was called since the last countdown ran. */
    onFinish?: () => void;
    /** Called at each tick with the milliseconds left. */
    onTick?: (remainingMs: number) => void;
    /** What it counts down to, above the time left. */
    label?: JSX.Element;
    /** Stands before the value, smaller and fainter, such as a currency. */
    prefix?: JSX.Element;
    /** Stands after the value, smaller and fainter, such as a unit. */
    suffix?: JSX.Element;
    /** The colour of the value. */
    color?: OsechiColor;
    /** Stands before the label and the value. */
    icon?: JSX.Element;
    /** `xs` to `xl` sets the size of the texts, the icon and the space beside it, `md` when unset; a number of pixels or any CSS length sets them all to that length. */
    size?: StatSize;
    children?: never;
  },
  StatPart | "body"
>;

const defaults = defaultsOf<StatCountdownProps>("StatCountdown")({ format: "HH:mm:ss" });

const frameMs = Math.ceil(1000 / 30);

function untilNow(value: Date | number | undefined): number {
  return value === undefined ? 0 : new Date(value).getTime() - Date.now();
}

export function StatCountdown(rawProps: StatCountdownProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const { count } = createCountdown({
    targetDate: () => props.value,
    interval: () => (showsFractions(props.format) ? frameMs : 1000),
    onTick: (remaining) => props.onTick?.(remaining),
    onComplete: () => props.onFinish?.(),
  });
  const [isLive, setLive] = createSignal(false);
  onSettled(() => {
    setLive(true);
  });
  const { root } = createParts("StatCountdown", styles, props, {
    keep: [
      "children",
      "color",
      "format",
      "icon",
      "label",
      "onFinish",
      "onTick",
      "prefix",
      "size",
      "suffix",
      "value",
    ],
    wraps: Object.keys(statClasses),
  });
  return (
    <Stat
      {...root}
      color={props.color}
      icon={props.icon}
      label={props.label}
      prefix={props.prefix}
      size={props.size}
      suffix={props.suffix}
      diff={Number.NaN}
      loading={false}
      value=""
      formatter={() => (
        <Show
          when={isLive()}
          fallback={
            <span aria-live="off">{countdownText(untilNow(props.value), props.format)}</span>
          }
        >
          <span aria-live="off">{countdownText(count(), props.format)}</span>
        </Show>
      )}
    />
  );
}

StatCountdown.classes = stableClassesLike("StatCountdown", statClasses);
StatCountdown.varsResolver = ((theme, { size }) =>
  Stat.varsResolver(theme, { size }, undefined)) satisfies VarsResolver<StatCountdownProps>;
StatCountdown.extend = extend<StatCountdownProps>;
StatCountdown.withProps = withProps(StatCountdown);
