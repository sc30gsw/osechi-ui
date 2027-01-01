import type { ComponentProps } from "@solidjs/web";
import { createContext, useContext } from "solid-js";
import type { DateStringValue } from "#/src/types.ts";

type PickedByAPress = {
  readonly pick: (date: DateStringValue) => void;
  readonly hover: (date: DateStringValue) => void;
};

export type WeekControlProps = Omit<
  ComponentProps<"button">,
  "children" | "disabled" | "tabindex" | "type"
> & {
  readonly [Attribute in `data-${string}`]?: string | number | boolean;
} & {
  /** Disables the week and its days. */
  disabled?: boolean;
  /** Marks the week and its days. Tab reaches the first enabled week with it. */
  selected?: boolean;
};

export type GetWeekControlProps = (weekStart: DateStringValue) => WeekControlProps | undefined;

export type WeekControls = PickedByAPress & {
  readonly hovered: () => DateStringValue | null;
  readonly propsOf: (weekStart: DateStringValue) => WeekControlProps;
};

type DayPicker = PickedByAPress & { readonly weeks?: WeekControls };

export const DayPickerContext = createContext<DayPicker | null>(null);

export function useDayPicker(): DayPicker | undefined {
  return useContext(DayPickerContext) ?? undefined;
}
