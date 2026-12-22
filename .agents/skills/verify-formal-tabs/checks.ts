import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const kernelFiles = [
  "tests/formal-differential.test.ts",
  "tests/roving-step.test.ts",
  "apps/playground/tests/keyboard-table.test.ts",
  "tests/formal-kernels.test.ts",
];
const differential = "tests/formal-differential.test.ts";
const rovingList = formalModels.rovingList;
const stepOver = formalModels.stepOver;
const controlled = formalModels.controlledTabs;
const rovingSpec = formalModels.rovingSpec;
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
        { run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: "the controlled tabs model takes, from each state it reaches, the steps that tests/support/formal-successors.ts restates" }] } },
        { run: agentReplay, expect: { fail: [{ file: agentReplay.files[0], test: agentAsksForNone }] } },
      ],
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
      edits: [{ file: controlled, replace: "IF request # value /\\ ReachesTheApp(request) THEN", with: "IF request # value THEN" }],
      steps: [{ run: { tool: "tlc", model: controlled }, expect: { fail: [{ file: controlled, saying: "Invariant aListThatKeepsATabNeverAsksForNone is violated" }] } }],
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
      edits: [{ file: "packages/core/src/step-over-disabled.ts", replace: "    if (next === undefined) return;", with: "    if (step.to === from || next === undefined) return;" }],
      steps: [{ run: { tool: "e2e", files: replayFiles, timeoutMs: replayTimeoutMs }, expect: { fail: [{ file: "apps/playground/tests/tabs.model.e2e.ts", test: "in Optional, with Notes selected and focus on Notes, press ArrowLeft: with no tab selected and focus on Notes" }] } }],
    },
    {
      name: "Home and End deselect as an arrow does",
      why: "Home and End on the selected tab must keep it selected.",
      edits: [{ file: "packages/core/src/tabs-request.ts", replace: '  const deselects = allowTabDeactivation && tab === selected && key !== "Home" && key !== "End";', with: "  const deselects = allowTabDeactivation && tab === selected;" }],
      steps: [
        { run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: "the controlled tabs model takes, from each state it reaches, the steps that tests/support/formal-successors.ts restates" }] } },
        { run: { tool: "e2e", files: replayFiles, timeoutMs: replayTimeoutMs }, expect: { fail: [{ file: "apps/playground/tests/tabs.model.e2e.ts", test: "in Optional, with Notes selected and focus on Notes, press Home: with Notes selected and focus on Notes" }] } },
      ],
    },
    {
      name: "the model lets Home and End deselect",
      why: "The model must state that only an arrow deselects.",
      edits: [{ file: rovingSpec, replace: ' /\\ key \\notin {"Home", "End"} THEN Null', with: " THEN Null" }],
      steps: [{ run: { tool: "tlc", model: rovingList }, expect: { fail: [{ file: rovingList, saying: "Action property onlyAnArrowWithNoTabToMoveToDeselects is violated" }] } }],
    },
    {
      name: "the model asks once for a tab the app does not hold",
      why: "Each key that leaves focus on a tab the app does not hold must ask the app again.",
      edits: [{ file: controlled, replace: "                /\\ Ask(RequestOfKey(List, value, focused, to, key))", with: "                /\\ IF to = focused THEN UNCHANGED asked ELSE Ask(to)" }],
      steps: [{ run: { tool: "tlc", model: controlled }, expect: { fail: [{ file: controlled, saying: "Invariant aKeyAsksAgainForATabTheAppDoesNotHold is violated" }] } }],
    },
    {
      name: "the kernel stops on a disabled tab",
      why: "The kernel must walk past every disabled item; the model and replay prove the same rule.",
      edits: [{ file: "packages/core/src/roving-step.ts", replace: "to: walk.find((index) => disabled[index] === false) ?? from", with: "to: walk[1] ?? from" }],
      steps: [
        { run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: "the step over model takes, from each state it reaches, the step that stepPastDisabled in packages/core gives" }] } },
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
      edits: [{ file: "packages/core/src/Tabs.tsx", replace: "      props.onChange?.(selected, changeDetailsOf(sdk));\n", with: "" }],
      steps: [{ run: { tool: "e2e", files: replayFiles, timeoutMs: replayTimeoutMs }, expect: { fail: [{ file: "apps/playground/tests/tabs.model.e2e.ts", test: "in Controlled, with the app's value Drafts, focus on no tab, click Inbox: with the app's value Inbox" }] } }],
    },
    {
      name: "a held list follows the request anyway",
      why: "An app that holds its value must keep it whatever it is asked.",
      edits: [{ file: controlled, replace: "  /\\ IF follows\n       THEN /\\ value' = asked", with: "  /\\ IF TRUE\n       THEN /\\ value' = asked" }],
      steps: [{ run: { tool: "tlc", model: controlled }, expect: { fail: [{ file: controlled, saying: "Action property aHeldListKeepsItsValue is violated" }] } }],
    },
    {
      name: "the app is not obliged to hear a request",
      why: "Every request must be heard by the app, so the app's step is fair.",
      edits: [{ file: controlled, replace: " /\\ WF_vars(appHearsTheRequest)", with: "" }],
      steps: [{ run: { tool: "tlc", model: controlled }, expect: { fail: [{ file: controlled, saying: "Temporal property theAppHearsEveryRequest was violated" }] } }],
    },
    {
      name: "Select none keeps focus",
      why: "An app that selects none takes focus off every tab, which the value rule reads.",
      edits: [{ file: controlled, replace: "  /\\ value' = Null\n  /\\ focused' = Null\n  /\\ UNCHANGED <<size, loop, follows, refused, deselects, asked>>", with: "  /\\ value' = Null\n  /\\ UNCHANGED <<size, loop, follows, refused, deselects, asked, focused>>" }],
      steps: [{ run: { tool: "tlc", model: controlled }, expect: { fail: [{ file: controlled, saying: "Action property theValueChangesOnlyAsTheAppDecides is violated" }] } }],
    },
    {
      name: "the app takes the next tab, not the asked one",
      why: "The app's value changes only to the tab it was asked for.",
      edits: [{ file: controlled, replace: "THEN /\\ value' = asked", with: "THEN /\\ value' = (asked + 1) % size" }],
      steps: [{ run: { tool: "tlc", model: controlled }, expect: { fail: [{ file: controlled, saying: "Action property theValueChangesOnlyAsTheAppDecides is violated" }] } }],
    },
    {
      name: "a click writes the value itself",
      why: "A controlled list shows the app's value, so a click only asks for it.",
      edits: [{ file: controlled, replace: "  /\\ focused' = tab\n  /\\ PressOn(tab)\n  /\\ UNCHANGED <<size, loop, follows, refused, deselects, value>>", with: "  /\\ focused' = tab\n  /\\ value' = tab\n  /\\ PressOn(tab)\n  /\\ UNCHANGED <<size, loop, follows, refused, deselects>>" }],
      steps: [{ run: { tool: "tlc", model: controlled }, expect: { fail: [{ file: controlled, saying: "Action property aHeldListKeepsItsValue is violated" }] } }],
    },
    {
      name: "a refusing tab still asks the app",
      why: "A click, Enter or Space on a tab whose own handler refuses it must ask the app for nothing.",
      edits: [{ file: controlled, replace: "PressOn(tab) == IF tab # refused THEN Ask(tab) ELSE UNCHANGED asked", with: "PressOn(tab) == Ask(tab)" }],
      steps: [{ run: { tool: "tlc", model: controlled }, expect: { fail: [{ file: controlled, saying: "Action property aRefusedTabAsksForNothing is violated" }] } }],
    },
    {
      name: "End goes one past the last tab",
      why: "End must go to the last enabled tab, which every model of the roving list reads.",
      edits: [{ file: rovingSpec, replace: "LastEnabled(list) == EnabledFrom(list, list.size - 1, -1)", with: "LastEnabled(list) == list.size" }],
      steps: [
        { run: { tool: "tlc", model: rovingList }, expect: { fail: [{ file: rovingList, saying: "Invariant focusRestsOnAnEnabledTab is violated" }] } },
        { run: { tool: "tlc", model: controlled }, expect: { fail: [{ file: controlled, saying: "Invariant focusRestsOnATabOfTheList is violated" }] } },
        { run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: "the roving list model takes, from each state it reaches, the steps that formal/tabs/roving-list.ts gives" }] } },
      ],
    },
    {
      name: "a click on a disabled tab selects it",
      why: "A click on a disabled tab must change nothing.",
      edits: [{ file: rovingList, replace: '  /\\ last\' = "clickDisabled"\n  /\\ UNCHANGED <<size, disabled, vertical, rightToLeft, loop, selectsOnMove, deselects,\n                 selected, focused, inPanel>>', with: '  /\\ last\' = "clickDisabled"\n  /\\ selected\' = tab\n  /\\ UNCHANGED <<size, disabled, vertical, rightToLeft, loop, selectsOnMove, deselects,\n                 focused, inPanel>>' }],
      steps: [{ run: { tool: "tlc", model: rovingList }, expect: { fail: [{ file: rovingList, saying: "Invariant selectionRestsOnAnEnabledTab is violated" }] } }],
    },
    {
      name: "Shift+Tab ignores the selected tab",
      why: "Shift+Tab from the panel must come back to the selected tab, not to the first enabled one.",
      edits: [{ file: rovingSpec, replace: "  TabStopOf(list, [selected |-> state.selected, focused |-> Null])", with: "  FirstEnabled(list)" }],
      steps: [
        { run: { tool: "tlc", model: rovingList }, expect: { fail: [{ file: rovingList, saying: "Invariant shiftTabFromThePanelMovesFocusToTheSelectedTab is violated" }] } },
        { run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: "the roving list model takes, from each state it reaches, the steps that formal/tabs/roving-list.ts gives" }] } },
      ],
    },
    {
      name: "Tab keeps focus on the tab",
      why: "Tab from a tab must leave the list, so focus is on no tab.",
      edits: [{ file: rovingList, replace: "  /\\ focused' = Null\n  /\\ last' = \"Tab\"", with: "  /\\ focused' = focused\n  /\\ last' = \"Tab\"" }],
      steps: [
        { run: { tool: "tlc", model: rovingList }, expect: { fail: [{ file: rovingList, saying: "Invariant focusIsOnATabOrThePanelNotBoth is violated" }] } },
        { run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: "the roving list model takes, from each state it reaches, the steps that formal/tabs/roving-list.ts gives" }] } },
      ],
    },
    {
      name: "the step over stops on the disabled tab",
      why: "The step over must move focus where the roving list says, past every disabled tab.",
      edits: [{ file: stepOver, replace: "  ELSE [handled |-> TRUE, to |-> WalkPast(WalkOf, 0)]", with: "  ELSE [handled |-> TRUE, to |-> IndexOf(WalkOf, 0)]" }],
      steps: [{ run: { tool: "tlc", model: stepOver }, expect: { fail: [{ file: stepOver, saying: "Invariant theKeyMovesFocusWhereTheRovingListSays is violated" }] } }],
    },
    {
      name: "the step over leaves every key to the SDK",
      why: "The step over must walk past a disabled tab where the SDK would stop on it.",
      edits: [{ file: stepOver, replace: "  ELSE [handled |-> TRUE, to |-> WalkPast(WalkOf, 0)]", with: "  ELSE [handled |-> FALSE, to |-> from]" }],
      steps: [
        { run: { tool: "tlc", model: stepOver }, expect: { fail: [{ file: stepOver, saying: "Invariant theSdkIsLeftOnlyKeysThatMoveToAnEnabledTab is violated" }] } },
        { run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: "the step over model takes, from each state it reaches, the step that stepPastDisabled in packages/core gives" }] } },
      ],
    },
  ],
});
