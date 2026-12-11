import { account, setupOf } from "#/apps/playground/src/sections/tabs-setups.ts";
import { stepOverConfigOf } from "#/formal/tabs/setups.ts";

export const setup = stepOverConfigOf(setupOf(account));
