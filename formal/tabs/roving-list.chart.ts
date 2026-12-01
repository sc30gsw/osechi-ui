import { optional, setupOf } from "#/apps/playground/src/sections/tabs-setups.ts";
import { rovingStartOf } from "#/formal/tabs/setups.ts";

export const setup = rovingStartOf(setupOf(optional));
