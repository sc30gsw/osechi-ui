import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/table-of-contents/TableOfContents.tla.ts";
const kernel = "packages/core/src/table-of-contents-states.ts";
const page = "packages/core/tests/table-of-contents-model.browser.test.tsx";
const component = "packages/core/src/create-heading-controls.ts";
const onThePage =
  "a TableOfContents takes every step of its model from every state: the controls it shows, the heading at the top of the page, the active control and the one that has the focus";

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
    {
      tool: "vitest",
      files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"],
    },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    kernelBreak(
      "a control without an id is made again at the first reading",
      "initialData without ids keeps its controls by their place.",
      "joinedPlace(heading.id) ?? heading.id",
      "heading.id",
      "theFirstReadingJoinsAControlToTheHeadingAtItsPlace",
    ),
    kernelBreak(
      "a later reading keeps a control for its place",
      "Once a control is joined to a heading, it follows the heading and not the place.",
      "joinedPlace(heading.id)",
      "(initial[index]?.id === undefined && index < initial.length ? index : undefined)",
      "theFocusStaysOnAHeadingThatStays",
    ),
    kernelBreak(
      "initialData stays on a page without headings",
      "Once the page is read the list is the page's, even if that is nothing.",
      "(read?.headings ?? initial)",
      "(read?.headings.length ? read.headings : initial)",
      "theControlsAreTheHeadingsRead",
    ),
    componentBreak(
      "each reading makes every control again",
      "A control whose heading stays keeps its element, and with it the focus.",
      "keyed: ({ key }) => key",
      "keyed: ({ data }) => data",
    ),
    componentBreak(
      "each reading joins the controls to the headings at their places",
      "Only the first reading does, or the focus goes to another heading.",
      "(before) => before ?? (",
      "() => (",
    ),
    componentBreak(
      "the list shows nothing until the headings are read",
      "initialData shows until then.",
      "initial: initial()",
      "initial: []",
    ),
    componentBreak(
      "a press scrolls nothing",
      "A press brings its heading to the top.",
      "data.getNode()?.scrollIntoView()",
      "data.getNode()",
    ),
    modelBreak(
      "the model's focus stays on a control that is gone",
      "The model's rule on the focus must fail when a reading ignores which controls it leaves.",
      'return kept < 0 ? "nothing" : headingsIn(page)[kept];',
      "return kept < 0 ? focus : headingsIn(page)[kept];",
      "theFocusStaysOnAHeadingThatStays",
    ),
    modelBreak(
      "the model's reading takes the focus away",
      "The model's rule that a heading that stays keeps the focus must fail when a reading drops it.",
      'return kept < 0 ? "nothing" : headingsIn(page)[kept];',
      'return "nothing";',
      "theFocusStaysOnAHeadingThatStays",
    ),
    modelBreak(
      "the model's reading marks no control",
      "The model's rule that one control is active must fail when a reading finds no nearest heading.",
      "active = nearestIn(page, page, top);",
      "active = 0;",
      "oneControlIsActiveOnceAnyHeadingIsRead",
    ),
    modelBreak(
      "the model marks a control before the headings are read",
      "The model's rule on the unread page must fail when a scroll looks for the nearest control of initialData.",
      "if (read && place !== top)",
      "if (place !== top)",
      "nothingIsActiveBeforeTheHeadingsAreRead",
    ),
    modelBreak(
      "the model's press reaches a heading before the reading",
      "The model's rule on an early press must fail when a control of initialData finds its heading.",
      'read ? nodeOf(shown, at, page) : "gone"',
      "nodeOf(shown, at, page)",
      "aPressBeforeTheReadingScrollsNothing",
    ),
    modelBreak(
      "the model's press scrolls nowhere",
      "The model's rule on a press must fail when the page stays where it is.",
      "scrollTo(positionOf(node))",
      "scrollTo(top)",
      "aPressBringsItsHeadingToTheTop",
    ),
    modelBreak(
      "the model's scroll marks the heading it left",
      "The model's rule on the active control must fail when a scroll measures from the place before it.",
      "nearestIn(shown, page, place)",
      "nearestIn(shown, page, top)",
      "aPressMakesTheHeadingAtTheTopActive",
    ),
    modelBreak(
      "the model marks another control as a heading comes",
      "The model's rule on the page alone must fail when a new heading moves the mark with no scroll and no reading.",
      '    heading === "b" ? isThere : has(page, "b"),\n  );\n',
      '    heading === "b" ? isThere : has(page, "b"),\n  );\n  if (read) active = nearestIn(shown, page, top);\n',
      "thePageAloneChangesNothingShown",
    ),
    modelBreak(
      "the model's list follows the page without a reading",
      "The model's rule on the list must fail when a heading that leaves takes its control with it.",
      '    heading === "b" ? isThere : has(page, "b"),\n  );\n',
      '    heading === "b" ? isThere : has(page, "b"),\n  );\n  if (!isThere) shown = page;\n',
      "thePageAloneChangesNothingShown",
    ),
  ],
});
