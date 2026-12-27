import { definePlugin } from "vite-plus/lint/plugins";
import { noAugmentSolidJs } from "#/scripts/lint/rules/no-augment-solid-js.ts";
import { noBrowserGlobalInRender } from "#/scripts/lint/rules/no-browser-global-in-render.ts";
import { noDirPseudoClass } from "#/scripts/lint/rules/no-dir-pseudo-class.ts";
import { noDroppedComponentRef } from "#/scripts/lint/rules/no-dropped-component-ref.ts";
import { noEffectWritesSignal } from "#/scripts/lint/rules/no-effect-writes-signal.ts";
import { noFastCheckRunner } from "#/scripts/lint/rules/no-fast-check-runner.ts";
import { noHoverWithoutMouse } from "#/scripts/lint/rules/no-hover-without-mouse.ts";
import { noModuleScopeJsx } from "#/scripts/lint/rules/no-module-scope-jsx.ts";
import { noModuleScopeLet } from "#/scripts/lint/rules/no-module-scope-let.ts";
import { noModuleScopeReactive } from "#/scripts/lint/rules/no-module-scope-reactive.ts";
import { noNondeterminismInRender } from "#/scripts/lint/rules/no-nondeterminism-in-render.ts";
import { noPartialEquals } from "#/scripts/lint/rules/no-partial-equals.ts";
import { noPropSeededState } from "#/scripts/lint/rules/no-prop-seeded-state.ts";
import { noSignalWriteInComponentBody } from "#/scripts/lint/rules/no-signal-write-in-component-body.ts";
import { noTapHighlight } from "#/scripts/lint/rules/no-tap-highlight.ts";
import { noTimedWait } from "#/scripts/lint/rules/no-timed-wait.ts";

export default definePlugin({
  meta: { name: "osechi" },
  rules: {
    "no-augment-solid-js": noAugmentSolidJs,
    "no-browser-global-in-render": noBrowserGlobalInRender,
    "no-dir-pseudo-class": noDirPseudoClass,
    "no-dropped-component-ref": noDroppedComponentRef,
    "no-effect-writes-signal": noEffectWritesSignal,
    "no-fast-check-runner": noFastCheckRunner,
    "no-hover-without-mouse": noHoverWithoutMouse,
    "no-module-scope-jsx": noModuleScopeJsx,
    "no-module-scope-let": noModuleScopeLet,
    "no-module-scope-reactive": noModuleScopeReactive,
    "no-nondeterminism-in-render": noNondeterminismInRender,
    "no-partial-equals": noPartialEquals,
    "no-prop-seeded-state": noPropSeededState,
    "no-signal-write-in-component-body": noSignalWriteInComponentBody,
    "no-tap-highlight": noTapHighlight,
    "no-timed-wait": noTimedWait,
  },
});
