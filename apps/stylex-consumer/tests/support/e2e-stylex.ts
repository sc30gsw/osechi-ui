import { test as base } from "@e2e-dev/web";
import type config from "../../../../e2e.stylex.config.ts";

export const test = base.extend<{}, {}, typeof config>({});
