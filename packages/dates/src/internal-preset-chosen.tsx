import { createContext } from "solid-js";
import type { DateValue } from "#/src/types.ts";

export type TakesAPreset = (value: DateValue) => void;

/** An input that holds a time beside its date takes a preset whole, where a picker of days writes its day alone. */
export const PresetChosenContext = createContext<TakesAPreset | null>(null);
