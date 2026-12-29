import { optional, setupOf } from "#/apps/playground/src/sections/tabs-setups.ts";
import { rovingStartOf } from "#/formal/tabs/setups.ts";

export const setup = rovingStartOf(setupOf(optional));
export const reached = { starts: 2336, states: 32880, steps: 350064 };
