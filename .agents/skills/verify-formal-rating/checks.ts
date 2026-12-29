import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/rating/Rating.tla.ts";
const kernel = "packages/core/src/rating-states.ts";
const component = "packages/core/src/create-rating.ts";
const page = "packages/core/tests/rating-model.browser.test.tsx";
const replay =
  "every step the rating model takes with the value held by takingApp, allowClear on, enabled at the start, calls and shows what the model says";

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;
const pageRun = {
  run: { tool: "vitest", files: [page] },
  expect: { fail: [{ file: page, test: replay }] },
} as const;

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
    {
      name: "the stars under the mouse stay after an ask",
      why: "A press that clears the rating must empty the stars while the mouse is still on them.",
      edits: [
        {
          file: kernel,
          replace: "      return { look: { pointed }, change: clears && to === from ? 0 : to };",
          with: "      return { look, change: clears && to === from ? 0 : to };",
        },
      ],
      steps: [modelRun("anAskShowsTheAnswerAtOnce")],
    },
    {
      name: "a star is told again while the mouse stays on it",
      why: "An app that loads something for a star must hear of it once.",
      edits: [
        {
          file: kernel,
          replace: "hover: to === pointed ? undefined : to",
          with: "hover: to",
        },
      ],
      steps: [modelRun("aStarIsToldOncePerVisit")],
    },
    {
      name: "a blur keeps the stars of the arrow keys",
      why: "Stars that nobody asked for must not stand once the user has gone.",
      edits: [
        {
          file: kernel,
          replace: "      return { look: previewed === pointed ? look : { pointed } };",
          with: "      return { look };",
        },
      ],
      steps: [modelRun("aBlurDropsWhatOnlyTheArrowsShowed")],
    },
    {
      name: "the component does not tell the kernel of a blur",
      why: "The kernel cannot drop the stars of the arrow keys if it never hears that the focus left.",
      edits: [
        {
          file: component,
          replace: 'onBlur: () => take({ name: "blur" })',
          with: "onBlur: () => undefined",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "the component forgets allowClear",
      why: "A press on the rating there is must clear it.",
      edits: [
        {
          file: component,
          replace: "clears: props.allowClear === true",
          with: "clears: false",
        },
      ],
      steps: [pageRun],
    },
  ],
});
