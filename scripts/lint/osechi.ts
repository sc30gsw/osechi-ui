import { definePlugin } from "vite-plus/lint/plugins";
import { ownRules } from "#/scripts/lint/own-rules.ts";

export default definePlugin({ meta: { name: "osechi" }, rules: await ownRules() });
