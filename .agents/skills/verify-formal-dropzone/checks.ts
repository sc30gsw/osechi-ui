import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/dropzone/Dropzone.tla.ts";
const fullScreenModel = "formal/dropzone/DropzoneFullScreen.tla.ts";
const dragTargets = "packages/dropzone/src/internal-drag-targets.ts";
const fullScreenPage = "packages/dropzone/tests/internal-full-screen-model.browser.test.tsx";
const kernel = "packages/dropzone/src/internal-dropzone-states.ts";
const controller = "packages/dropzone/src/internal-dropzone.ts";
const page = "packages/dropzone/tests/internal-dropzone-model.browser.test.tsx";
const pageReplay =
  "every step the dropzone model takes shows the verdict and calls onDrop for the read the model says, on a real element";


const modelRun = (refused: typeof model | typeof fullScreenModel, saying: string) =>
  ({
    run: { tool: "tlc", model: refused },
    expect: { fail: [{ file: refused, saying }] },
  }) as const;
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
      files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"],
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
        modelRun(fullScreenModel, "itShowsExactlyWhileADragOfFilesItHeardIsOverThePage"),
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
      steps: [modelRun(model, "aReadThatIsLateChangesNoVerdict")],
    },
    {
      name: "a drag under an open dialog counts",
      why: "While the file dialog is open the page is not the user's to drop on.",
      edits: [
        {
          file: kernel,
          replace: "      return states.dialogOpen ? states : changed({ dragRead: signal.read });",
          with: "      return changed({ dragRead: signal.read });",
        },
      ],
      steps: [modelRun(model, "aDragUnderAnOpenDialogStartsNoRead")],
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
      steps: [modelRun(model, "aDisabledDropzoneShowsNothing")],
    },
  ],
});
