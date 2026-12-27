import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.navLink;
const kernel = "packages/core/src/nav-link-states.ts";
const differential = "tests/formal-nav-link-differential.test.ts";
const replay =
  "the nav link model takes, from each state it reaches, the steps that the kernel in packages/core/src/nav-link-states.ts gives for a click, a Space and one that a handler prevents";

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
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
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
      "return !disabled;",
      "return disabled || !disabled;",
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
      "IF disabled \\/ button THEN Stay",
      "IF disabled THEN Stay",
      "Action property aButtonLeavesSpaceToItsClick is violated",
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
