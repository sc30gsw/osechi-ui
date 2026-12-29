import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/scroll/Headroom.tla.ts";
const kernel = "packages/primitives/src/internal-scroll-decisions.ts";
const fold = "packages/primitives/src/internal-scroll.ts";
const primitive = "packages/primitives/tests/create-headroom.browser.test.ts";
const steps = "every step the headroom model takes when it is fixed at 1 and hides over 2";
const inTheBrowser = {
  tool: "vitest",
  files: [primitive],
  testNamePattern: "every step the headroom model takes",
  seed: 830045300,
} as const;
const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;
const browserFails = {
  run: inTheBrowser,
  expect: { fail: [{ file: primitive, test: steps }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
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
      steps: [modelRun("theFixedZoneShowsItFully")],
    },
    {
      name: "the fixed scroll threshold excludes equality",
      why: "A scroll exactly at fixedAt is inside the fixed zone.",
      edits: [
        {
          file: kernel,
          replace: "  if (move.to <= setup.fixedAt) return headroomAt(move.to, setup);",
          with: "  if (move.to < setup.fixedAt) return headroomAt(move.to, setup);",
        },
      ],
      steps: [modelRun("theFixedZoneShowsItFully")],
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
      steps: [modelRun("fixedIsTheZone")],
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
      steps: [modelRun("aSettlingResizeKeepsTheDirectionAndReleasesNothing")],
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
      steps: [modelRun("aScrollUpPinsItAndAScrollDownReleasesIt")],
    },
    {
      name: "a resize never settles",
      why: "The rule that every resize settles must fail when nothing is owed the settle.",
      edits: [{ file: model, replace: "/** @fair */\nexport const settle", with: "export const settle" }],
      steps: [modelRun("aResizeSettles")],
    },
  ],
});
