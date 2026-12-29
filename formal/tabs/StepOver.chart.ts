import { account, setupOf } from "#/apps/playground/src/sections/tabs-setups.ts";
import { stepOverConfigOf } from "#/formal/tabs/setups.ts";

export const setup = stepOverConfigOf(setupOf(account));
export const reached = { starts: 4176, states: 8352, steps: 4176 };
