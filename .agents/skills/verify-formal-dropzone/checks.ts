import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.dropzone;
const fullScreenModel = formalModels.dropzoneFullScreen;
const dragTargets = "packages/dropzone/src/internal-drag-targets.ts";
const fullScreenDifferential = "tests/formal-dropzone-full-screen-differential.test.ts";
const fullScreenPage = "packages/dropzone/tests/internal-full-screen-model.browser.test.tsx";
const kernel = "packages/dropzone/src/internal-dropzone-states.ts";
const controller = "packages/dropzone/src/internal-dropzone.ts";
const differential = "tests/formal-dropzone-differential.test.ts";
const page = "packages/dropzone/tests/internal-dropzone-model.browser.test.tsx";
const replay =
  "the dropzone model takes, from each state it reaches, the steps that the kernel in packages/dropzone/src/internal-dropzone-states.ts gives for a drag, a drop, a paste, the file dialog, and a read that ends";
const pageReplay =
  "every step the dropzone model takes shows the verdict and calls onDrop for the read the model says, on a real element";

const fullScreenReplay =
  "the full-screen dropzone model takes, from each state it reaches, the steps that the kernel in packages/dropzone/src/internal-drag-targets.ts gives for a drag that enters, leaves and ends";
const fullScreenPageReplay =
  "every step the full-screen dropzone model takes shows and hides it as the model says, on a real page";

const kernelRun = {
  run: { tool: "vitest", files: [differential] },
  expect: { fail: [{ file: differential, test: replay }] },
} as const;
const pageRun = {
  run: { tool: "vitest", files: [page] },
  expect: { fail: [{ file: page, test: pageReplay }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "tlc", model: fullScreenModel },
    {
      tool: "vitest",
      files: [differential, fullScreenDifferential, "tests/formal-kernels.test.ts"],
    },
    { tool: "vitest", files: [page, fullScreenPage] },
  ],
  breaks: [
    {
      name: "an element removed under the drag stays held",
      why: "A full-screen dropzone would cover the page after the drag has left it.",
      edits: [
        {
          file: dragTargets,
          replace: "index !== left && signal.isInside(target)",
          with: "index !== left",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [fullScreenDifferential] },
          expect: { fail: [{ file: fullScreenDifferential, test: fullScreenReplay }] },
        },
        {
          run: { tool: "vitest", files: [fullScreenPage] },
          expect: { fail: [{ file: fullScreenPage, test: fullScreenPageReplay }] },
        },
      ],
    },
    {
      name: "a late read of a drag shows its verdict",
      why: "A drag that left before its files arrived would leave accept or reject on the page.",
      edits: [
        {
          file: kernel,
          replace: "      return states.dragRead === signal.read\n",
          with: "      return states.dragRead !== null\n",
        },
      ],
      steps: [kernelRun, pageRun],
    },
    {
      name: "a drag under an open dialog counts",
      why: "While the file dialog is open the page is not the user's to drop on.",
      edits: [
        {
          file: kernel,
          replace: "      return states.dialogOpen ? states : { ...states, dragRead: signal.read };",
          with: "      return { ...states, dragRead: signal.read };",
        },
      ],
      steps: [kernelRun, pageRun],
    },
    {
      name: "a drop that was overtaken still calls onDrop",
      why: "Only the last drop counts, however late the one before it is read.",
      edits: [
        {
          file: controller,
          replace: "    if (held.states.dropRead !== read || !held.live) return;",
          with: "    if (!held.live) return;",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "a disabled dropzone keeps its verdict",
      why: "A dropzone disabled in the middle of a drag takes no files, so it must not say that it does.",
      edits: [
        {
          file: kernel,
          replace: '  return takesDrags ? states.shown : "idle";',
          with: '  return takesDrags ? states.shown : states.shown;',
        },
      ],
      steps: [kernelRun, pageRun],
    },
    {
      name: "the model keeps the verdict when the drag leaves",
      why: "The model's rule that a verdict shows only while a drag is over must fail when leaving clears nothing.",
      edits: [
        {
          file: model,
          replace: "  /\\ over\n  /\\ over' = FALSE\n  /\\ shown' = \"idle\"\n  /\\ dragRead' = None\n  /\\ called' = None\n  /\\ UNCHANGED <<dialog, dropRead, going, disabled>>\n  /\\ See\n\nDrop(read) ==",
          with: "  /\\ over\n  /\\ over' = FALSE\n  /\\ shown' = shown\n  /\\ dragRead' = None\n  /\\ called' = None\n  /\\ UNCHANGED <<dialog, dropRead, going, disabled>>\n  /\\ See\n\nDrop(read) ==",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [
              {
                file: model,
                saying: "Invariant aVerdictShowsOnlyWhileADragIsOver is violated",
              },
            ],
          },
        },
        kernelRun,
      ],
    },
  ],
});
