import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/nav-link/NavLink.tla.ts";
const kernel = "packages/core/src/nav-link-states.ts";
const page = "packages/core/tests/nav-link-model.browser.test.tsx";
const component = "packages/core/src/NavLink.tsx";
const onThePage =
  "a NavLink takes every step of its model from every state: whether its nested links are open, what its app is asked for, the handler that ran, and whether the browser's own action was stopped";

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

const ruleBreak =
  (file: string) => (name: string, why: string, replace: string, by: string, rule: string) => ({
    name,
    why,
    edits: [{ file, replace, with: by }],
    steps: [
      { run: { tool: "tlc" as const, model }, expect: { fail: [{ file: model, saying: rule }] } },
    ],
  });
const kernelBreak = ruleBreak(kernel);
const modelBreak = ruleBreak(model);

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    kernelBreak(
      "a disabled link opens",
      "A disabled link ignores a click and Space.",
      "nested && !disabled && !prevented",
      "nested && !prevented",
      "aDisabledLinkIgnoresEveryPress",
    ),
    kernelBreak(
      "a prevented press opens the nested links",
      "A handler that prevents the default stops the change.",
      "nested && !disabled && !prevented",
      "nested && !disabled",
      "aPreventedPressMovesNothing",
    ),
    kernelBreak(
      "a disabled link calls onClick",
      "A disabled link calls no onClick.",
      "hears: !isClick || !disabled",
      "hears: true",
      "onlyAClickOnADisabledLinkIsNotHeard",
    ),
    kernelBreak(
      "a held Space turns the nested links at every repeat",
      "The key repeats while Space is down, and that is one press.",
      "toggles: takes && !repeated",
      "toggles: takes",
      "aHeldSpaceTurnsNothing",
    ),
    kernelBreak(
      "a held Space scrolls the page",
      "A link that takes Space keeps the page still for as long as the key is down.",
      "disabled : takes,",
      "disabled : takes && !repeated,",
      "aSpaceThatALinkTakesNeverScrolls",
    ),
    kernelBreak(
      "the Space of a button turns the nested links",
      "The browser clicks a button at its Space, so the link would open and close at once.",
      "(isClick || !button)",
      "true",
      "aButtonLeavesSpaceToItsClick",
    ),
    kernelBreak(
      "a click on a link with nested links is followed",
      "A click opens the nested links and leaves the page where it is.",
      "isClick ? nested || disabled : takes",
      "isClick ? disabled : takes",
      "aClickThatIsHeardIsNeverFollowed",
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
      "props.onKeyDown, event.repeat)",
      "props.onKeyDown, false)",
    ),
    modelBreak(
      "the model's second press repeats the first",
      "The model's rule that each press turns the latest state must fail when a press reads the state the app has not changed yet.",
      'if (owned) asked = latest()',
      'if (owned) asked = opened',
      "eachPressTurnsTheLatestState",
    ),
    modelBreak(
      "the model's owned link opens by itself",
      "The model's rule that an owned link moves only with its app must fail when a press moves it.",
      "  else opened = !opened;",
      "  opened = !opened;",
      "anOwnedLinkMovesOnlyWithItsApp",
    ),
    modelBreak(
      "the model's owned link opens by itself and asks nobody",
      "The rule must fail too when no request shows that the press reached an owned link.",
      'if (owned) asked = latest() ? "closed" : "open";\n  else opened',
      "opened",
      "anOwnedLinkMovesOnlyWithItsApp",
    ),
    modelBreak(
      "the model asks an app that does not own the state",
      "The model's rule that only an owner is asked must fail when every press asks.",
      "if (owned) asked",
      "if (owned || !owned) asked",
      "onlyAnAppThatOwnsItIsAsked",
    ),
  ],
});
