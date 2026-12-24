import { createContext } from "solid-js";
import type { ModalsContextValue } from "#/src/types.ts";

export const ModalsContext = createContext<ModalsContextValue | null>(null);
