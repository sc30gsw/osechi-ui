import { definePlugin } from "vite-plus/lint/plugins";
import { noEffectWritesSignal } from "#/scripts/lint/rules/no-effect-writes-signal.ts";
import { noModuleScopeLet } from "#/scripts/lint/rules/no-module-scope-let.ts";
import { noModuleScopeReactive } from "#/scripts/lint/rules/no-module-scope-reactive.ts";
import { noPropSeededState } from "#/scripts/lint/rules/no-prop-seeded-state.ts";

export default definePlugin({
  meta: { name: "solix" },
  rules: {
    "no-effect-writes-signal": noEffectWritesSignal,
    "no-module-scope-let": noModuleScopeLet,
    "no-module-scope-reactive": noModuleScopeReactive,
    "no-prop-seeded-state": noPropSeededState,
  },
});
