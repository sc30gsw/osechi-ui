import { skillChecks } from "#/scripts/skill-checks.ts";

const kernelFiles = [
  "tests/roving-step.model.test.ts",
  "apps/playground/tests/keyboard-table.test.ts",
  "tests/formal-kernels.test.ts",
];
const protocolFiles = ["apps/playground/tests/tabs.test.ts"];
const protocolE2eFiles = ["apps/playground/tests/tabs-protocol.e2e.ts"];
const generatedKeyAndPlace = "for a generated list, key and place on the page";
const replayFiles = ["apps/playground/tests/tabs.model.e2e.ts"];
const sdkRovingFocus = "packages/core/node_modules/@ui-sdk/core/dist/foundation/focus/roving-focus.js";

export default skillChecks({
  run: [
    { tool: "tla-ts", model: "formal/tabs/roving-list.model.ts" },
    { tool: "tla-ts", model: "formal/tabs/step-over.model.ts" },
    { tool: "tla-ts", model: "formal/tabs/controlled-tabs.model.ts" },
    { tool: "vitest", files: kernelFiles },
    { tool: "vitest", files: protocolFiles },
    { tool: "e2e", files: protocolE2eFiles, seed: -742600836 },
    { tool: "e2e", files: ["apps/playground/tests/tabs.e2e.ts"] },
    { tool: "e2e", files: replayFiles, timeoutMs: 600_000 },
  ],
  breaks: [
    {
      name: "the shell does not step over disabled tabs",
      why: "The DOM shell must call the kernel and move focus past disabled tabs.",
      edits: [{ file: "packages/core/src/step-over-disabled.ts", replace: "  const onKeyDown = (event: KeyboardEvent & { currentTarget: HTMLElement }) => {\n", with: "  const onKeyDown = (event: KeyboardEvent & { currentTarget: HTMLElement }) => {\n    return;\n" }],
      steps: [
        { run: { tool: "e2e", files: replayFiles, timeoutMs: 600_000 }, expect: { fail: [{ file: "apps/playground/tests/tabs.model.e2e.ts", saying: "in Optional, with Notes selected and focus on Notes, press ArrowLeft: with Files selected and focus on Files" }] } },
        { run: { tool: "e2e", files: protocolE2eFiles, seed: -742600836, timeoutMs: 600_000 }, expect: { fail: [{ file: "apps/playground/tests/tabs-protocol.e2e.ts", saying: "the sequences that failed in CI as the first run in a cold engine agree with the model" }] } },
      ],
    },
    {
      name: "the kernel stops on a disabled tab",
      why: "The kernel must walk past every disabled item; the model and replay prove the same rule.",
      edits: [{ file: "packages/core/src/roving-step.ts", replace: "  if (disabled[index]) return walkPast(disabled, from, walk, walked + 1);\n", with: "" }],
      steps: [
        { run: { tool: "tla-ts", model: "formal/tabs/step-over.model.ts" }, expect: { fail: [{ file: "formal/tabs/StepOverModel.tla", saying: "Invariant theKeyMovesFocusWhereTheRovingListSays is violated" }] } },
        { run: { tool: "e2e", files: replayFiles, timeoutMs: 600_000 }, expect: { fail: [{ file: "apps/playground/tests/tabs.model.e2e.ts", saying: "in Optional, with Notes selected and focus on Notes, press ArrowLeft: with Files selected and focus on Files" }] } },
      ],
    },
    {
      name: "the drive lets the page scroll",
      why: "The drive must hold back the browser scroll of a key the list leaves alone so later clicks reach their tab.",
      edits: [{ file: "apps/playground/tests/support/tabs.ts", replace: "    if (!prevented && scrollKeys.includes(event.key)) event.preventDefault();\n", with: "" }],
      steps: [
        { run: { tool: "e2e", files: protocolE2eFiles, grep: generatedKeyAndPlace, seed: -742600836, timeoutMs: 600_000 }, expect: { fail: [{ file: "apps/playground/tests/tabs-protocol.e2e.ts", saying: "the list prevents the default of the arrows along it, Home and End and leaves the arrows across it to the browser" }] } },
      ],
    },
    {
      name: "the drive prevents Enter and Space",
      why: "The drive may prevent only keys the browser would scroll for, never keys that activate a tab.",
      edits: [{ file: "apps/playground/tests/support/tabs.ts", replace: 'const keysThatScroll = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"];', with: 'const keysThatScroll = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End", "Enter", " "];' }],
      steps: [{ run: { tool: "e2e", files: replayFiles, timeoutMs: 600_000 }, expect: { fail: [{ file: "apps/playground/tests/tabs.model.e2e.ts", saying: "in Manual vertical, with One selected and focus on Two, press Enter: with Two selected and focus on Two" }] } }],
    },
    {
      name: "the drive records after preventing",
      why: "The drive must record whether the page prevented the key before it applies its own scroll prevention.",
      edits: [
        {
          file: "apps/playground/tests/support/tabs.ts",
          replace: "    prevented = event.defaultPrevented;\n    if (!prevented && scrollKeys.includes(event.key)) event.preventDefault();",
          with: "    if (!prevented && scrollKeys.includes(event.key)) event.preventDefault();\n    prevented = event.defaultPrevented;",
        },
      ],
      steps: [
        { run: { tool: "e2e", files: protocolE2eFiles, grep: generatedKeyAndPlace, seed: -742600836, timeoutMs: 600_000 }, expect: { fail: [{ file: "apps/playground/tests/tabs-protocol.e2e.ts", saying: "the list prevents the default of the arrows along it, Home and End and leaves the arrows across it to the browser" }] } },
      ],
    },
    {
      name: "the shell prevents a key across the list",
      why: "A key across the list belongs to the browser and must not be prevented.",
      edits: [{ file: "packages/core/src/step-over-disabled.ts", replace: "    if (!step.handled) return;\n    event.preventDefault();", with: "    event.preventDefault();\n    if (!step.handled) return;" }],
      steps: [
        { run: { tool: "e2e", files: protocolE2eFiles, grep: generatedKeyAndPlace, seed: -742600836, timeoutMs: 600_000 }, expect: { fail: [{ file: "apps/playground/tests/tabs-protocol.e2e.ts", saying: "the list prevents the default of the arrows along it, Home and End and leaves the arrows across it to the browser" }] } },
      ],
    },
    {
      name: "the SDK leaves the keys it moves on unprevented",
      why: "The SDK must prevent exactly the keys that move along the list so the drive and replay can check the contract.",
      edits: [{ file: sdkRovingFocus, replace: "      event.preventDefault();\n      const next = list.find((item) => item.key === to);", with: "      const next = list.find((item) => item.key === to);" }],
      steps: [
        { run: { tool: "e2e", files: protocolE2eFiles, grep: generatedKeyAndPlace, seed: -742600836, timeoutMs: 600_000 }, expect: { fail: [{ file: "apps/playground/tests/tabs-protocol.e2e.ts", saying: "the list prevents the default of the arrows along it, Home and End and leaves the arrows across it to the browser" }] } },
      ],
    },
    {
      name: "Tabs never notify the app",
      why: "A Tabs root must forward every selection request to its consumer, with the details of the request.",
      edits: [{ file: "packages/core/src/Tabs.tsx", replace: "      props.onChange?.(selected, changeDetailsOf(sdk));\n", with: "" }],
      steps: [{ run: { tool: "e2e", files: replayFiles, timeoutMs: 600_000 }, expect: { fail: [{ file: "apps/playground/tests/tabs.model.e2e.ts", saying: "in Controlled, with the app's value Drafts, focus on no tab and the tab stop on Drafts, click Inbox: with the app's value Inbox" }] } }],
    },
  ],
});
