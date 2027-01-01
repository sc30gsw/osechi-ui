import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/expanding-status/ExpandingStatus.tla.ts";
const kernel = "packages/animated/src/internal-expanding-status-states.ts";
const page = "packages/animated/tests/expanding-status-model.browser.test.tsx";
const onThePage =
  "an ExpandingStatus takes every step of its model from every state: whether its card is open, what its app is asked for, and where the focus is";

const componentBreak = (file: string, name: string, why: string, replace: string, by: string) => ({
  name,
  why,
  edits: [{ file, replace, with: by }],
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
    { tool: "vitest", files: ["tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    kernelBreak(
      "a second press of the target leaves the card open",
      "Each press of the target turns the card.",
      "return !opened;",
      "return true;",
      "eachPressTurnsTheLatestState",
    ),
    kernelBreak(
      "a press of the card leaves it open",
      "A press beside the controls of the card closes it.",
      'case "card-press":\n      return true;',
      'case "card-press":\n      return false;',
      "aPressOfTheOpenCardCloses",
    ),
    kernelBreak(
      "a press outside closes a card that the app keeps open",
      "closeOnClickOutside={false} keeps the card open.",
      "return settings.closeOnClickOutside;",
      "return true;",
      "aPressOutsideClosesOnlyWhereTheAppLetsIt",
    ),
    kernelBreak(
      "Escape closes a card that the app keeps open",
      "closeOnEscape={false} keeps the card open.",
      "return settings.closeOnEscape;",
      "return true;",
      "escapeClosesOnlyWhereTheAppLetsIt",
    ),
    kernelBreak(
      "Escape on another control of the page closes the card",
      "Escape there belongs to that control, such as a field that undoes its edit.",
      'case "escape-elsewhere":\n      return false;',
      'case "escape-elsewhere":\n      return true;',
      "escapeOnAnotherControlIsNotOurs",
    ),
    componentBreak(
      "packages/animated/src/ExpandingStatus.tsx",
      "a second press before the app answers asks for the same state",
      "Each press asks for the opposite of the state asked for last.",
      "askedFor(what, asked.now(), props)",
      "askedFor(what, isOpened(), props)",
    ),
    componentBreak(
      "packages/animated/src/ExpandingStatus.tsx",
      "Escape with the focus nowhere leaves the card open",
      "The page tells the kernel where the focus is when Escape is pressed.",
      'isNowhere(event.target) ? "escape-nowhere" : "escape-elsewhere"',
      '"escape-elsewhere"',
    ),
    componentBreak(
      "packages/animated/src/internal-pressed-control.ts",
      "a press of a control in the card closes it",
      "The press of a control is the control's own.",
      "isElement(node) && node.matches(controls)",
      "isElement(node) && node.matches('nothing')",
    ),
    modelBreak(
      "the model's focus stays in the card that closes",
      "The model's rule that the focus is never in a closed card must fail when a close leaves it there.",
      'if (!next && focus === "card") focus = "target";',
      "",
      "theFocusIsNeverInAClosedCard",
    ),
    modelBreak(
      "the model's owned card moves by itself",
      "The model's rule that an owned card moves only with its app must fail when a press moves it.",
      "  else shows(next);",
      "  shows(next);",
      "anOwnedCardMovesOnlyWithItsApp",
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
