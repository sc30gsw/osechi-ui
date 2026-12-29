import { skillChecks } from "#/scripts/skill-checks.ts";

const kernelFiles = [
  "tests/formal-typescript-models.test.ts",
  "tests/roving-step.test.ts",
  "apps/playground/tests/keyboard-table.test.ts",
  "tests/formal-kernels.test.ts",
];
const rovingList = "formal/tabs/RovingList.tla.ts";
const stepOver = "formal/tabs/StepOver.tla.ts";
const controlled = "formal/tabs/ControlledTabs.tla.ts";
const rovingSpec = "formal/tabs/roving-list.ts";
const kernel = "packages/core/src/roving-step.ts";
const protocolFiles = ["apps/playground/tests/tabs.test.ts"];
const protocolE2eFiles = ["apps/playground/tests/tabs-protocol.e2e.ts"];
const generatedKeyAndPlace = "for a generated list, key and place on the page";
const coldEngineSequences = "the sequences that failed in CI as the first run in a cold engine";
const replayFiles = ["apps/playground/tests/tabs.model.e2e.ts"];
const replayTimeoutMs = 900_000;
const agentReplay = {
  tool: "e2e",
  config: "e2e.agents.config.ts",
  files: ["apps/playground/tests/dev/tabs-agent.model.e2e.ts"],
  timeoutMs: replayTimeoutMs,
} as const;
const agentAsksForNone =
  "in Controlled, with the app's value Drafts, focus on no tab, an agent sets no tab: with the app's value Drafts, focus on no tab";
const sdkRovingFocus = "packages/core/node_modules/@ui-sdk/core/dist/foundation/focus/roving-focus.js";

const modelRun = (model: string, saying: string) =>
  ({ run: { tool: "tlc", model }, expect: { fail: [{ file: model, saying }] } }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model: rovingList },
    { tool: "tlc", model: stepOver },
    { tool: "tlc", model: controlled },
    { tool: "vitest", files: kernelFiles },
    { tool: "vitest", files: protocolFiles },
    { tool: "e2e", files: protocolE2eFiles, seed: -742600836 },
    { tool: "e2e", files: ["apps/playground/tests/tabs.e2e.ts"] },
    { tool: "e2e", files: replayFiles, timeoutMs: replayTimeoutMs },
    agentReplay,
  ],
  breaks: [
    {
      name: "Tabs let an agent ask for no tab",
      why: "With allowTabDeactivation off, the list must never ask the app for no tab, whoever sets the value.",
      edits: [{ file: "packages/core/src/tabs-request.ts", replace: "  return selected !== null || allowTabDeactivation;", with: "  return true;" }],
      steps: [
        modelRun(controlled, "aListThatKeepsATabNeverAsksForNone"),
        { run: agentReplay, expect: { fail: [{ file: agentReplay.files[0], test: agentAsksForNone }] } },
      ],
    },
    {
      name: "Tabs keep a request for no tab from an app that takes it",
      why: "With allowTabDeactivation on, an agent that sets no tab must reach the app.",
      edits: [{ file: "packages/core/src/tabs-request.ts", replace: "  return selected !== null || allowTabDeactivation;", with: "  return selected !== null;" }],
      steps: [modelRun(controlled, "anAgentAsksForAnyTabAndForNoneWhereTheListDeselects")],
    },
    {
      name: "Tabs skip the guard",
      why: "Tabs must refuse an agent's request for no tab before it reaches onChange, not only keep the kernel that says so.",
      edits: [{ file: "packages/core/src/Tabs.tsx", replace: "      if (!reachesTheApp(selected, props.allowTabDeactivation)) {\n        sdk.cancel();\n        return;\n      }\n", with: "" }],
      steps: [{ run: agentReplay, expect: { fail: [{ file: agentReplay.files[0], test: agentAsksForNone }] } }],
    },
    {
      name: "the model passes a request for no tab on",
      why: "The model must state that a list that keeps a tab never asks the app for none.",
      edits: [{ file: controlled, replace: "request !== value && reachesTheApp(orNull(request), deselects)", with: "request !== value" }],
      steps: [modelRun(controlled, "aListThatKeepsATabNeverAsksForNone")],
    },
    {
      name: "the shell does not step over disabled tabs",
      why: "The DOM shell must call the kernel and move focus past disabled tabs.",
      edits: [{ file: "packages/core/src/step-over-disabled.ts", replace: "  const onKeyDown = (event: KeyboardEvent & { currentTarget: HTMLElement }) => {\n", with: "  const onKeyDown = (event: KeyboardEvent & { currentTarget: HTMLElement }) => {\n    return;\n" }],
      steps: [
        { run: { tool: "e2e", files: replayFiles, timeoutMs: replayTimeoutMs }, expect: { fail: [{ file: "apps/playground/tests/tabs.model.e2e.ts", test: "in Vertical, with Alpha selected and focus on Alpha, press ArrowUp: with Gamma selected and focus on Gamma" }] } },
        { run: { tool: "e2e", files: protocolE2eFiles, grep: coldEngineSequences, seed: -742600836, timeoutMs: 600_000 }, expect: { fail: [{ file: "apps/playground/tests/tabs-protocol.e2e.ts", test: "the sequences that failed in CI as the first run in a cold engine agree with the model" }] } },
      ],
    },
    {
      name: "a key that leaves focus on its tab asks for nothing",
      why: "The shell must hand a key that leaves focus where it is to Tabs, which selects or deselects the tab.",
      edits: [{ file: "packages/core/src/step-over-disabled.ts", replace: "    if (disabled[step.to]) return;", with: "    if (disabled[step.to] || step.to === from) return;" }],
      steps: [{ run: { tool: "e2e", files: replayFiles, timeoutMs: replayTimeoutMs }, expect: { fail: [{ file: "apps/playground/tests/tabs.model.e2e.ts", test: "in Optional, with Notes selected and focus on Notes, press ArrowLeft: with no tab selected and focus on Notes" }] } }],
    },
    {
      name: "Home and End deselect as an arrow does",
      why: "Home and End on the selected tab must keep it selected.",
      edits: [{ file: "packages/core/src/tabs-request.ts", replace: '  const deselects = allowTabDeactivation && tab === selected && key !== "Home" && key !== "End";', with: "  const deselects = allowTabDeactivation && tab === selected;" }],
      steps: [
        modelRun(controlled, "aKeyAsksForTheTabTheRovingListSelects"),
        { run: { tool: "e2e", files: replayFiles, timeoutMs: replayTimeoutMs }, expect: { fail: [{ file: "apps/playground/tests/tabs.model.e2e.ts", test: "in Optional, with Notes selected and focus on Notes, press Home: with Notes selected and focus on Notes" }] } },
      ],
    },
    {
      name: "the model lets Home and End deselect",
      why: "The model must state that only an arrow deselects.",
      edits: [{ file: rovingSpec, replace: "list.deselects && to === from && selected === from && key !== \"Home\" && key !== \"End\"", with: "list.deselects && to === from && selected === from" }],
      steps: [modelRun(rovingList, "onlyAnArrowWithNoTabToMoveToDeselects")],
    },
    {
      name: "the model asks once for a tab the app does not hold",
      why: "Each key that leaves focus on a tab the app does not hold must ask the app again.",
      edits: [{ file: controlled, replace: "  focused = to;\n  asked = requestAfter(request);\n", with: "  if (to !== focused) asked = requestAfter(request);\n  focused = to;\n" }],
      steps: [modelRun(controlled, "aKeyAsksAgainForATabTheAppDoesNotHold")],
    },
    {
      name: "the kernel stops on a disabled tab",
      why: "The kernel must walk past every disabled item; the model and replay prove the same rule.",
      edits: [{ file: kernel, replace: "to: walk.find((index) => disabled[index] === false) ?? from", with: "to: walk[1] ?? from" }],
      steps: [
        modelRun(stepOver, "theKeyMovesFocusWhereTheRovingListSays"),
        { run: { tool: "e2e", files: replayFiles, timeoutMs: replayTimeoutMs }, expect: { fail: [{ file: "apps/playground/tests/tabs.model.e2e.ts", test: "in Vertical, with Alpha selected and focus on Alpha, press Home: with Alpha selected and focus on Alpha" }] } },
      ],
    },
    {
      name: "the drive lets the page scroll",
      why: "The drive must hold back the browser scroll of a key the list leaves alone so later clicks reach their tab.",
      edits: [{ file: "apps/playground/tests/support/press-key.ts", replace: "    if (!prevented && scrollKeys.includes(event.key)) event.preventDefault();\n", with: "" }],
      steps: [
        { run: { tool: "e2e", files: protocolE2eFiles, grep: generatedKeyAndPlace, seed: -742600836, timeoutMs: 600_000 }, expect: { fail: [{ file: "apps/playground/tests/tabs-protocol.e2e.ts", test: "the list prevents the default of the arrows along it, Home and End and leaves the arrows across it to the browser" }] } },
      ],
    },
    {
      name: "the drive prevents Enter and Space",
      why: "The drive may prevent only keys the browser would scroll for, never keys that activate a tab.",
      edits: [{ file: "apps/playground/tests/support/press-key.ts", replace: 'const keysThatScroll = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"];', with: 'const keysThatScroll = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End", "Enter", " "];' }],
      steps: [{ run: { tool: "e2e", files: replayFiles, timeoutMs: replayTimeoutMs }, expect: { fail: [{ file: "apps/playground/tests/tabs.model.e2e.ts", test: "in Manual vertical, with One selected and focus on Two, press Enter: with Two selected and focus on Two" }] } }],
    },
    {
      name: "the drive records after preventing",
      why: "The drive must record whether the page prevented the key before it applies its own scroll prevention.",
      edits: [
        {
          file: "apps/playground/tests/support/press-key.ts",
          replace: "    prevented = event.defaultPrevented;\n    if (!prevented && scrollKeys.includes(event.key)) event.preventDefault();",
          with: "    if (!prevented && scrollKeys.includes(event.key)) event.preventDefault();\n    prevented = event.defaultPrevented;",
        },
      ],
      steps: [
        { run: { tool: "e2e", files: protocolE2eFiles, grep: generatedKeyAndPlace, seed: -742600836, timeoutMs: 600_000 }, expect: { fail: [{ file: "apps/playground/tests/tabs-protocol.e2e.ts", test: "the list prevents the default of the arrows along it, Home and End and leaves the arrows across it to the browser" }] } },
      ],
    },
    {
      name: "the shell prevents a key across the list",
      why: "A key across the list belongs to the browser and must not be prevented.",
      edits: [{ file: "packages/core/src/step-over-disabled.ts", replace: "    if (!step.handled) return;\n    event.preventDefault();", with: "    event.preventDefault();\n    if (!step.handled) return;" }],
      steps: [
        { run: { tool: "e2e", files: protocolE2eFiles, grep: generatedKeyAndPlace, seed: -742600836, timeoutMs: 600_000 }, expect: { fail: [{ file: "apps/playground/tests/tabs-protocol.e2e.ts", test: "the list prevents the default of the arrows along it, Home and End and leaves the arrows across it to the browser" }] } },
      ],
    },
    {
      name: "the SDK leaves the keys it moves on unprevented",
      why: "The SDK must prevent exactly the keys that move along the list so the drive and replay can check the contract.",
      edits: [{ file: sdkRovingFocus, replace: "      event.preventDefault();\n      cancelMove?.();\n      const next = list.find((item) => item.key === to);", with: "      cancelMove?.();\n      const next = list.find((item) => item.key === to);" }],
      steps: [
        { run: { tool: "e2e", files: protocolE2eFiles, grep: generatedKeyAndPlace, seed: -742600836, timeoutMs: 600_000 }, expect: { fail: [{ file: "apps/playground/tests/tabs-protocol.e2e.ts", test: "the list prevents the default of the arrows along it, Home and End and leaves the arrows across it to the browser" }] } },
      ],
    },
    {
      name: "Tabs never notify the app",
      why: "A Tabs root must forward every selection request to its consumer, with the details of the request.",
      edits: [{ file: "packages/core/src/Tabs.tsx", replace: "      props.onChange?.(selected, details);\n", with: "" }],
      steps: [{ run: { tool: "e2e", files: replayFiles, timeoutMs: replayTimeoutMs }, expect: { fail: [{ file: "apps/playground/tests/tabs.model.e2e.ts", test: "in Controlled, with the app's value Drafts, focus on no tab, click Inbox: with the app's value Inbox" }] } }],
    },
    {
      name: "a held list follows the request anyway",
      why: "An app that holds its value must keep it whatever it is asked.",
      edits: [{ file: controlled, replace: "  if (follows) value = asked;", with: "  value = asked;" }],
      steps: [modelRun(controlled, "aHeldListKeepsItsValue")],
    },
    {
      name: "the app is not obliged to hear a request",
      why: "Every request must be heard by the app, so the app's step is fair.",
      edits: [{ file: controlled, replace: "/** @fair */\n", with: "" }],
      steps: [modelRun(controlled, "theAppHearsEveryRequest")],
    },
    {
      name: "Select none keeps focus",
      why: "An app that selects none takes focus off every tab, which the value rule reads.",
      edits: [{ file: controlled, replace: "  value = none;\n  focused = none;\n", with: "  value = none;\n" }],
      steps: [modelRun(controlled, "theValueChangesOnlyAsTheAppDecides")],
    },
    {
      name: "the app takes the next tab, not the asked one",
      why: "The app's value changes only to the tab it was asked for.",
      edits: [{ file: controlled, replace: "  if (follows) value = asked;", with: "  if (follows) value = tabAt((asked + 1) % size);" }],
      steps: [modelRun(controlled, "theValueChangesOnlyAsTheAppDecides")],
    },
    {
      name: "a click writes the value itself",
      why: "A controlled list shows the app's value, so a click only asks for it.",
      edits: [{ file: controlled, replace: "  focused = tab;\n  pressOn(tab);\n", with: "  focused = tab;\n  value = tab;\n  pressOn(tab);\n" }],
      steps: [modelRun(controlled, "aHeldListKeepsItsValue")],
    },
    {
      name: "a refusing tab still asks the app",
      why: "A click, Enter or Space on a tab whose own handler refuses it must ask the app for nothing.",
      edits: [{ file: controlled, replace: "  asked = tab === refused ? nothing : requestAfter(tab);", with: "  asked = requestAfter(tab);" }],
      steps: [modelRun(controlled, "aRefusedTabAsksForNothing")],
    },
    {
      name: "Enter on a refusing tab still asks the app",
      why: "The rule holds each press by itself, not only the helper that a click and a key share.",
      edits: [{ file: controlled, replace: "    pressOn(focused);", with: "    asked = requestAfter(focused);" }],
      steps: [modelRun(controlled, "aRefusedTabAsksForNothing")],
    },
    {
      name: "End goes one past the last tab",
      why: "End must go to the last enabled tab, which every model of the roving list reads.",
      edits: [{ file: rovingSpec, replace: "  return enabledFrom(list, list.size - 1, -1);", with: "  return list.size;" }],
      steps: [
        modelRun(rovingList, "focusRestsOnAnEnabledTab"),
        modelRun(controlled, "focusRestsOnATabOfTheListItShows"),
      ],
    },
    {
      name: "a click on a disabled tab selects it",
      why: "A click on a disabled tab must change nothing.",
      edits: [{ file: rovingList, replace: "  if (disabled[tab]) last = \"clickDisabled\";", with: "  if (!disabled[tab]) return;\n  selected = tab;\n  last = \"clickDisabled\";" }],
      steps: [modelRun(rovingList, "selectionRestsOnAnEnabledTab")],
    },
    {
      name: "Shift+Tab ignores the selected tab",
      why: "Shift+Tab from the panel must come back to the selected tab, not to the first enabled one.",
      edits: [{ file: rovingSpec, replace: "  return tabStopOf(list, { selected: state.selected, focused: null });", with: "  return firstEnabled(list);" }],
      steps: [
        modelRun(rovingList, "shiftTabFromThePanelMovesFocusToTheSelectedTab"),
      ],
    },
    {
      name: "Tab keeps focus on the tab",
      why: "Tab from a tab must leave the list, so focus is on no tab.",
      edits: [{ file: rovingList, replace: "  focused = none;\n  last = \"Tab\";", with: "  last = \"Tab\";" }],
      steps: [
        modelRun(rovingList, "focusIsOnATabOrThePanelNotBoth"),
      ],
    },
    {
      name: "the step over leaves every key to the SDK",
      why: "The step over must walk past a disabled tab where the SDK would stop on it.",
      edits: [{ file: kernel, replace: "exceptPlainMoves\" && plainMove)", with: "exceptPlainMoves\")" }],
      steps: [modelRun(stepOver, "theKeyMovesFocusWhereTheRovingListSays")],
    },
    {
      name: "the step over leaves a key with no tab to go to to the SDK",
      why: "The SDK would ask for nothing at the end of a list that does not wrap, so the step over must take the key.",
      edits: [{ file: kernel, replace: "disabled[first] === false;", with: "disabled[first] !== true;" }],
      steps: [modelRun(stepOver, "theSdkIsLeftOnlyKeysThatMoveToAnEnabledTab")],
    },
    {
      name: "the step over takes a key across the list",
      why: "An arrow across the list belongs to the page, so the step over must leave it alone.",
      edits: [{ file: kernel, replace: "  if (walk === undefined) return { handled: false };", with: "  if (walk === undefined) return { handled: true, to: from };" }],
      steps: [modelRun(stepOver, "everyKeyAcrossTheListIsLeftToThePage")],
    },
    {
      name: "a click never deselects",
      why: "A click, Enter or Space on the selected tab must select none where the list deselects.",
      edits: [{ file: rovingSpec, replace: "list.deselects && state.selected === tab ? null : tab", with: "tab" }],
      steps: [modelRun(rovingList, "aPressSelectsTheFocusedTabOrNoneWhereItDeselects")],
    },
    {
      name: "a key selects in a list whose arrows do not select",
      why: "Where arrows only move focus, no arrow, Home or End may change the selection.",
      edits: [{ file: rovingSpec, replace: "      list.selectsOnMove && !isAcross(list, key)", with: "      !isAcross(list, key)" }],
      steps: [modelRun(rovingList, "aKeySelectsNothingWhereArrowsDoNotSelect")],
    },
  ],
});
