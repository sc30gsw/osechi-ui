import type { JSX } from "@solidjs/web";
import { CalendarHeader, type CalendarHeaderProps } from "#/src/CalendarHeader.tsx";
import { type CalendarLevel, isTurnDisabled, type Turn } from "#/src/internal-pages.ts";
import type {
  CalendarHeaderLevelSettings,
  CalendarHeaderSettings,
} from "#/src/internal-shared-settings.ts";
import { toDateString } from "#/src/to-date-string.ts";
import type { DateStringValue, DateValue } from "#/src/types.ts";

export const levelHeaderSettings = [
  "previousIcon",
  "nextIcon",
  "previousLabel",
  "nextLabel",
  "onPrevious",
  "onNext",
  "previousDisabled",
  "nextDisabled",
  "withPrevious",
  "withNext",
  "headerControlsOrder",
  "levelControlAriaLabel",
  "size",
  "fullWidth",
] as const satisfies readonly (keyof LevelHeaderSettings)[];

export const levelUpSettings = [
  "onLevelClick",
  "hasNextLevel",
] as const satisfies readonly (keyof CalendarHeaderLevelSettings)[];

export type LevelHeaderSettings = CalendarHeaderSettings & {
  /** Disables the previous button, or enables it with `false`. Unset, it is disabled when the page holds `minDate` or comes before it. */
  previousDisabled?: boolean;
  /** Disables the next button, or enables it with `false`. Unset, it is disabled when the page holds `maxDate` or comes after it. */
  nextDisabled?: boolean;
  /** Size of the header and of every control below it: `xs` to `xl`, a number of pixels or any CSS length. */
  size?: CalendarHeaderProps["size"];
};

type LevelHeaderProps = {
  label: JSX.Element;
  level: CalendarLevel;
  page: DateStringValue;
  settings: LevelHeaderSettings &
    CalendarHeaderLevelSettings & {
      readonly minDate?: DateValue;
      readonly maxDate?: DateValue;
      readonly unstyled?: boolean;
    };
};

export function LevelHeader(props: LevelHeaderProps): JSX.Element {
  const isDisabled = (turn: Turn) =>
    props.settings[`${turn}Disabled`] ??
    isTurnDisabled(
      turn,
      {
        date: props.page,
        minDate: toDateString(props.settings.minDate),
        maxDate: toDateString(props.settings.maxDate),
      },
      props.level,
    );
  return (
    <CalendarHeader
      label={props.label}
      previousIcon={props.settings.previousIcon}
      nextIcon={props.settings.nextIcon}
      previousLabel={props.settings.previousLabel}
      nextLabel={props.settings.nextLabel}
      onPrevious={props.settings.onPrevious}
      onNext={props.settings.onNext}
      onLevelClick={props.settings.onLevelClick}
      hasNextLevel={props.level !== "decade" && props.settings.hasNextLevel}
      previousDisabled={isDisabled("previous")}
      nextDisabled={isDisabled("next")}
      withPrevious={props.settings.withPrevious}
      withNext={props.settings.withNext}
      headerControlsOrder={props.settings.headerControlsOrder}
      levelControlAriaLabel={props.settings.levelControlAriaLabel}
      size={props.settings.size}
      fullWidth={props.settings.fullWidth}
      unstyled={props.settings.unstyled}
    />
  );
}
