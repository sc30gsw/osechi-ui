import { account, setupOf } from "#/apps/playground/src/sections/tabs-setups.ts";
import { rovingConfigOf } from "#/formal/tabs/setups.ts";

const { size, disabled, vertical, rightToLeft, loop } = rovingConfigOf(setupOf(account));

export const setup = { size, disabled, vertical, rightToLeft, loop };
