import { definePlugin } from "vite-plus/lint/plugins";
import { noModuleScopeLet } from "#/scripts/lint/rules/no-module-scope-let.ts";
import { noModuleScopeReactive } from "#/scripts/lint/rules/no-module-scope-reactive.ts";

export default definePlugin({
  meta: { name: "solix" },
  rules: {
    "no-module-scope-let": noModuleScopeLet,
    "no-module-scope-reactive": noModuleScopeReactive,
  },
});
