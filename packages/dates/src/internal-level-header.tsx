import type { JSX } from "@solidjs/web";
import { CalendarHeader, type CalendarHeaderProps } from "#/src/CalendarHeader.tsx";
import { SelectPageContext } from "#/src/internal-level-select.ts";
import { isTurnDisabled, type ShownPages, type Turn } from "#/src/internal-pages.ts";
import type {
  CalendarHeaderLevelSettings,
  CalendarHeaderSettings,
} from "#/src/internal-shared-settings.ts";
import { toDateString } from "#/src/to-date-string.ts";
import type { CalendarLevel, DateStringValue, DateValue } from "#/src/types.ts";

export const groupHeaderSettings = [
  "previousIcon",
  "nextIcon",
  "previousLabel",
  "nextLabel",
  "onPrevious",
  "onNext",
  "previousDisabled",
  "nextDisabled",
  "headerControlsOrder",
  "size",
  "fullWidth",
] as const satisfies readonly (keyof LevelHeaderSettings)[];

export const levelHeaderSettings = [
  ...groupHeaderSettings,
  "withPrevious",
  "withNext",
  "levelControlAriaLabel",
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

export type TurnSettings = Pick<
  LevelHeaderSettings,
  "onPrevious" | "onNext" | "previousDisabled" | "nextDisabled"
> & {
  readonly minDate?: DateValue;
  readonly maxDate?: DateValue;
};

type LevelHeaderProps = {
  label: JSX.Element;
  level: CalendarLevel;
  page: DateStringValue;
  settings: LevelHeaderSettings &
    CalendarHeaderLevelSettings &
    TurnSettings & { readonly locale?: string; readonly unstyled?: boolean };
};

export function isTurnOff(
  turn: Turn,
  settings: TurnSettings,
  shown: ShownPages,
  level: CalendarLevel,
): boolean {
  return (
    settings[`${turn}Disabled`] ??
    isTurnDisabled(
      turn,
      {
        date: shown.date,
        numberOfColumns: shown.numberOfColumns,
        minDate: toDateString(settings.minDate),
        maxDate: toDateString(settings.maxDate),
      },
      level,
    )
  );
}

export function LevelHeader(props: LevelHeaderProps): JSX.Element {
  const isDisabled = (turn: Turn) =>
    isTurnOff(turn, props.settings, { date: props.page }, props.level);
  const page = {
    level: () => props.level,
    page: () => props.page,
    locale: () => props.settings.locale,
    bounds: () => ({
      minDate: toDateString(props.settings.minDate),
      maxDate: toDateString(props.settings.maxDate),
    }),
  };
  return (
    <SelectPageContext value={page}>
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
    </SelectPageContext>
  );
}
