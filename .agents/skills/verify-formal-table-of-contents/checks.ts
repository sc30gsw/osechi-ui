import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.tableOfContents;
const kernel = "packages/core/src/table-of-contents-states.ts";
const differential = "tests/formal-table-of-contents-differential.test.ts";
const page = "packages/core/tests/table-of-contents-model.browser.test.tsx";
const component = "packages/core/src/create-heading-controls.ts";
const onThePage =
  "a TableOfContents takes every step of its model from every state: the controls it shows, the heading at the top of the page, the active control and the one that has the focus";
const replay =
  "the table of contents model takes, from each state it reaches, the steps that the kernel in packages/core/src/table-of-contents-states.ts gives for a reading, a scroll, a heading that comes or goes and a press";

const breakIn =
  (file: string, test: string, name: string) =>
  (what: string, why: string, replace: string, by: string) => ({
    name: what,
    why,
    edits: [{ file, replace, with: by }],
    steps: [
      {
        run: { tool: "vitest" as const, files: [test] },
        expect: { fail: [{ file: test, test: name }] },
      },
    ],
  });

const kernelBreak = breakIn(kernel, differential, replay);
const componentBreak = breakIn(component, page, onThePage);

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
      "a control without an id is made again at the first reading",
      "initialData without ids keeps its controls by their place.",
      "joinedPlace(heading.id) ?? heading.id",
      "heading.id",
    ),
    kernelBreak(
      "a later reading keeps a control for its place",
      "Once a control is joined to a heading, it follows the heading and not the place.",
      "joinedPlace(heading.id)",
      "(initial[index]?.id === undefined && index < initial.length ? index : undefined)",
    ),
    kernelBreak(
      "initialData stays on a page without headings",
      "Once the page is read the list is the page's, even if that is nothing.",
      "(read?.headings ?? initial)",
      "(read?.headings.length ? read.headings : initial)",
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
      `focus' = IF HeadingJoined(focus) \\in Members(page) THEN HeadingJoined(focus) ELSE "nothing"`,
      "focus' = focus",
      "Invariant theFocusIsOnAControlThatShows is violated",
    ),
    modelBreak(
      "the model's reading takes the focus away",
      "The model's rule that a heading that stays keeps the focus must fail when a reading drops it.",
      `focus' = IF HeadingJoined(focus) \\in Members(page) THEN HeadingJoined(focus) ELSE "nothing"`,
      `focus' = "nothing"`,
      "Action property theFocusStaysOnAHeadingThatStays is violated",
    ),
    modelBreak(
      "the model's later reading moves the focus to the first heading",
      "The model's rule that a heading that stays keeps the focus must fail when a reading goes by place.",
      "  ELSE control\n",
      `  ELSE IF control \\in Members(shown) /\\ page # <<>> THEN page[1] ELSE "nothing"\n`,
      "Action property theFocusStaysOnAHeadingThatStays is violated",
    ),
    modelBreak(
      "the model's reading marks no control",
      "The model's rule that one control is active must fail when a reading finds no nearest heading.",
      "active' = NearestIn(page, page, top)",
      "active' = 0",
      "Invariant oneControlIsActiveOnceAnyHeadingIsRead is violated",
    ),
    modelBreak(
      "the model marks a control before the headings are read",
      "The model's rule on the unread page must fail when a scroll looks for the nearest control of initialData.",
      "IF read /\\ place # top",
      "IF place # top",
      "Invariant nothingIsActiveBeforeTheHeadingsAreRead is violated",
    ),
    modelBreak(
      "the model's press reaches a heading before the reading",
      "The model's rule on an early press must fail when a control of initialData finds its heading.",
      "Reaches(at) == read /\\ NodeOf",
      "Reaches(at) == NodeOf",
      "Action property aPressBeforeTheReadingScrollsNothing is violated",
    ),
    modelBreak(
      "the model's press scrolls nowhere",
      "The model's rule on a press must fail when the page stays where it is.",
      "THEN ScrolledTo(PositionOf(NodeOf(shown, at, page)))",
      "THEN ScrolledTo(top)",
      "Action property aPressBringsItsHeadingToTheTop is violated",
    ),
    modelBreak(
      "the model's scroll marks the heading it left",
      "The model's rule on the active control must fail when a scroll measures from the place before it.",
      "NearestIn(shown, page, place)",
      "NearestIn(shown, page, top)",
      "Action property aPressMakesTheHeadingAtTheTopActive is violated",
    ),
    modelBreak(
      "the model marks another control as a heading comes",
      "The model's rule on the page alone must fail when a new heading moves the mark with no scroll and no reading.",
      "\\cup {heading})\n  /\\ UNCHANGED <<initial, read, shown, top, active, focus>>",
      "\\cup {heading})\n  /\\ active' = IF read THEN NearestIn(shown, page', top) ELSE active\n  /\\ UNCHANGED <<initial, read, shown, top, focus>>",
      "Action property thePageAloneChangesNothingShown is violated",
    ),
  ],
});
