import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.headroom;
const kernel = "packages/primitives/src/internal-scroll-decisions.ts";
const fold = "packages/primitives/src/internal-scroll.ts";
const differential = "tests/formal-differential.test.ts";
const primitive = "packages/primitives/tests/create-headroom.browser.test.ts";
const replay =
  "the headroom model takes, from each state it reaches, the position, direction, progress and callbacks that the kernel in packages/primitives/src/internal-scroll-decisions.ts gives for a scroll up, down or sideways, a resize and its settle";
const steps = "every step the headroom model takes when it is fixed at 1 and hides over 2";
const inTheBrowser = {
  tool: "vitest",
  files: [primitive],
  testNamePattern: "every step the headroom model takes",
  seed: 830045300,
} as const;
const replayFails = {
  run: { tool: "vitest", files: [differential] },
  expect: { fail: [{ file: differential, test: replay }] },
} as const;
const browserFails = {
  run: inTheBrowser,
  expect: { fail: [{ file: primitive, test: steps }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
    inTheBrowser,
  ],
  breaks: [
    {
      name: "a scroll into the fixed zone while a resize settles leaves the header as it was",
      why: "A resize that shortens the page to its top must show the header, since no scroll is left to bring it back.",
      edits: [
        {
          file: kernel,
          replace: "  if (y <= setup.fixedAt) return headroomAt(y, setup);\n  return { progress: state.progress, fixed: false,",
          with: "  return { progress: state.progress, fixed: y <= setup.fixedAt,",
        },
      ],
      steps: [replayFails, browserFails],
    },
    {
      name: "a scroll out of the fixed zone while a resize settles still counts as fixed",
      why: "A header that still counts as fixed measures the next scroll up from fixedAt, and hides.",
      edits: [
        {
          file: kernel,
          replace: "  return { progress: state.progress, fixed: false,",
          with: "  return { progress: state.progress, fixed: state.fixed,",
        },
      ],
      steps: [replayFails, browserFails],
    },
    {
      name: "a scroll while a resize settles counts as a scroll of the user",
      why: "A layout shift a resize makes must not turn the direction.",
      edits: [
        {
          file: kernel,
          replace: "    state: place.settling\n",
          with: "    state: false\n",
        },
      ],
      steps: [replayFails, browserFails],
    },
    {
      name: "a resize never holds back the scrolls after it",
      why: "The fold must tell the kernel that a resize is settling.",
      edits: [
        {
          file: fold,
          replace: "            fold.place = { ...fold.place, settling: true };",
          with: "            fold.place = { ...fold.place, settling: false };",
        },
      ],
      steps: [browserFails],
    },
    {
      name: "a scroll up out of the fixed zone releases the header",
      why: "onRelease follows a scroll down, so a scroll up keeps the header pinned.",
      edits: [
        {
          file: kernel,
          replace: '    pinnedByDirection: directionOf(move) === "up",',
          with: "    pinnedByDirection: false,",
        },
      ],
      steps: [replayFails, browserFails],
    },
    {
      name: "the model keeps the header hidden when a settling resize puts the page in the fixed zone",
      why: "The model's rule that the fixed zone shows the header in full must fail when a settling scroll into it changes nothing.",
      edits: [
        {
          file: model,
          replace: "          /\\ progress' = IF Zone(to) THEN Full ELSE progress",
          with: "          /\\ progress' = progress",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [{ file: model, saying: "Invariant theFixedZoneShowsItFully is violated" }],
          },
        },
        replayFails,
      ],
    },
    {
      name: "the model never settles a resize",
      why: "The model's rule that every resize settles must fail when nothing is owed the settle.",
      edits: [
        {
          file: model,
          replace: "Spec == Init /\\ [][Next]_vars /\\ WF_vars(settle)",
          with: "Spec == Init /\\ [][Next]_vars",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [{ file: model, saying: "Temporal property aResizeSettles was violated" }],
          },
        },
      ],
    },
  ],
});
