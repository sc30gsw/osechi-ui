import { controlled, controlledSetupOf } from "#/apps/playground/src/sections/tabs-setups.ts";
import { controlledStartOf } from "#/formal/tabs/setups.ts";

export const setup = controlledStartOf(controlledSetupOf(controlled));
export const reached = { starts: 400, states: 6834, steps: 26658 };
