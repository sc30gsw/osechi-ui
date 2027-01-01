import { createContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import { requiredContext } from "#/src/parent-context.ts";

export type TiltPart = "layer";

export const TiltContext = createContext<Carrier<TiltPart> | null>(null);

export const useTilt = requiredContext(TiltContext, "Tilt");
