import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.navLink;
const kernel = "packages/core/src/nav-link-states.ts";
const differential = "tests/formal-nav-link-differential.test.ts";
const page = "packages/core/tests/nav-link-model.browser.test.tsx";
const component = "packages/core/src/NavLink.tsx";
const onThePage =
  "a NavLink takes every step of its model from every state: whether its nested links are open, what its app is asked for, the handler that ran, and whether the browser's own action was stopped";
const replay =
  "the nav link model takes, from each state it reaches, the steps that the kernel in packages/core/src/nav-link-states.ts gives for a click, a Space, a held Space and a press that a handler prevents";

const kernelBreak = (name: string, why: string, replace: string, by: string) => ({
  name,
  why,
  edits: [{ file: kernel, replace, with: by }],
  steps: [
    {
      run: { tool: "vitest" as const, files: [differential] },
      expect: { fail: [{ file: differential, test: replay }] },
    },
  ],
});

const componentBreak = (name: string, why: string, replace: string, by: string) => ({
  name,
  why,
  edits: [{ file: component, replace, with: by }],
  steps: [
    {
      run: { tool: "vitest" as const, files: [page] },
      expect: { fail: [{ file: page, test: onThePage }] },
    },
  ],
});

const modelBreak = (name: string, why: string, replace: string, by: string, rule: string) => ({
  name,
  why,
  edits: [{ file: model, replace, with: by }],
  steps: [
    { run: { tool: "tlc" as const, model }, expect: { fail: [{ file: model, saying: rule }] } },
  ],
});

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts", page] },
  ],
  breaks: [
    kernelBreak(
      "a disabled link opens",
      "A disabled link ignores a click and Space.",
      "nested && !disabled && !prevented",
      "nested && !prevented",
    ),
    kernelBreak(
      "a prevented press opens the nested links",
      "A handler that prevents the default stops the change.",
      "nested && !disabled && !prevented",
      "nested && !disabled",
    ),
    kernelBreak(
      "a disabled link calls onClick",
      "A disabled link calls no onClick.",
      "hears: !isClick || !disabled",
      "hears: true",
    ),
    kernelBreak(
      "a held Space turns the nested links at every repeat",
      "The key repeats while Space is down, and that is one press.",
      "toggles: takes && !repeated",
      "toggles: takes",
    ),
    kernelBreak(
      "a held Space scrolls the page",
      "A link that takes Space keeps the page still for as long as the key is down.",
      "disabled : takes,",
      "disabled : takes && !repeated,",
    ),
    componentBreak(
      "a second press before the app answers asks for the same state",
      "Each press asks for the opposite of the state asked for last.",
      "const next = !asked.now();",
      "const next = !opened();",
    ),
    componentBreak(
      "the link does not tell the kernel that the key repeats",
      "The browser says in the event that a held key repeats.",
      "repeated: event instanceof KeyboardEvent && event.repeat",
      "repeated: false",
    ),
    modelBreak(
      "the model's disabled link opens",
      "The model's rule that a disabled link ignores every press must fail when a click turns it over.",
      "/\\ IF disabled THEN Stay ELSE Toggle",
      "/\\ Toggle",
      "Action property aDisabledLinkIgnoresEveryPress is violated",
    ),
    modelBreak(
      "the model's button opens at its Space",
      "The model's rule that a button leaves Space to its click must fail when Space turns it over.",
      "stopped' = ~(disabled \\/ button)\n  /\\ IF disabled \\/ button THEN Stay",
      "stopped' = ~(disabled \\/ button)\n  /\\ IF disabled THEN Stay",
      "Action property aButtonLeavesSpaceToItsClick is violated",
    ),
    modelBreak(
      "the model's held Space turns the nested links",
      "The model's rule that a held Space turns nothing must fail when each repeat is a press.",
      "stopped' = ~(disabled \\/ button)\n  /\\ Stay",
      "stopped' = ~(disabled \\/ button)\n  /\\ IF disabled \\/ button THEN Stay ELSE Toggle",
      "Action property aHeldSpaceTurnsNothing is violated",
    ),
    modelBreak(
      "the model's Space scrolls the page",
      "The model's rule on the page must fail when the link leaves the browser's action to Space.",
      "stopped' = ~(disabled \\/ button)\n  /\\ Stay",
      "stopped' = FALSE\n  /\\ Stay",
      "Action property aSpaceThatALinkTakesNeverScrolls is violated",
    ),
    modelBreak(
      "the model's click is followed",
      "The model's rule on a click must fail when the browser follows the link.",
      "stopped' = TRUE\n  /\\ IF disabled",
      "stopped' = disabled\n  /\\ IF disabled",
      "Action property aClickOnALinkWithNestedLinksIsNeverFollowed is violated",
    ),
    modelBreak(
      "the model's second press repeats the first",
      "The model's rule that each press turns the latest state must fail when a press reads the state the app has not changed yet.",
      "asked' = Request(~Latest)",
      "asked' = Request(~opened)",
      "Action property eachPressTurnsTheLatestState is violated",
    ),
    modelBreak(
      "the model's owned link opens by itself",
      "The model's rule that an owned link moves only with its app must fail when a press moves it.",
      "THEN asked' = Request(~Latest) /\\ UNCHANGED opened",
      "THEN asked' = Request(~Latest) /\\ opened' = ~opened",
      "Action property anOwnedLinkMovesOnlyWithItsApp is violated",
    ),
  ],
});
