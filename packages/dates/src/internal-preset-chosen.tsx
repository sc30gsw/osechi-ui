import { createContext } from "solid-js";
import type { DateValue } from "#/src/types.ts";

export type TakesAPreset = (value: DateValue) => void;

export const PresetChosenContext = createContext<TakesAPreset | null>(null);
