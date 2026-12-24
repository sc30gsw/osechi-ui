import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const { scroller, scrollIntoView } = formalModels;
const scrollerKernel = "packages/primitives/src/internal-scroller-decisions.ts";
const scrollIntoViewKernel = "packages/primitives/src/internal-scroll-into-view-decisions.ts";
const differential = "tests/formal-scroll-to-differential.test.ts";
const scrollerPage = "packages/primitives/tests/create-scroller.browser.test.ts";
const scrollIntoViewPage = "packages/primitives/tests/create-scroll-into-view.browser.test.ts";

const scrollerKernelRun = {
  run: { tool: "vitest", files: [differential] },
  expect: {
    fail: [{ file: differential, test: "the scroller model takes, from each state it reaches" }],
  },
} as const;
const scrollIntoViewKernelRun = {
  run: { tool: "vitest", files: [differential] },
  expect: {
    fail: [
      { file: differential, test: "the scroll into view model takes, from each state it reaches" },
    ],
  },
} as const;
const scrollerPageRun = {
  run: { tool: "vitest", files: [scrollerPage], testNamePattern: "model takes" },
  expect: { fail: [{ file: scrollerPage, test: "every step the scroller model takes" }] },
} as const;
const scrollIntoViewPageRun = {
  run: { tool: "vitest", files: [scrollIntoViewPage], testNamePattern: "model takes", seed: 1049353790 },
  expect: {
    fail: [{ file: scrollIntoViewPage, test: "every step the scroll into view model takes" }],
  },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model: scroller },
    { tool: "tlc", model: scrollIntoView },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
    {
      tool: "vitest",
      files: [scrollerPage, scrollIntoViewPage],
      testNamePattern: "model takes",
      seed: 1049353790,
    },
  ],
  breaks: [
    {
      name: "a drag that moved swallows no click",
      why: "Letting go over a link after a drag would open it.",
      edits: [
        {
          file: scrollerKernel,
          replace: "swallowing: state.swallowing || state.moved };",
          with: "swallowing: state.swallowing };",
        },
      ],
      steps: [scrollerKernelRun, scrollerPageRun],
    },
    {
      name: "a drag that leaves swallows the next click",
      why: "A drag let go of outside is ended by no click, so the swallow would take the next key's.",
      edits: [
        {
          file: scrollerKernel,
          replace: "return { dragging: false, moved: state.moved, swallowing: state.swallowing };",
          with: 'return dragAfter(state, "released");',
        },
      ],
      steps: [scrollerKernelRun, scrollerPageRun],
    },
    {
      name: "the swallow outlives a release that no click follows",
      why: "The primitive must tell the kernel that no click came, or the next key's click is lost.",
      edits: [
        {
          file: "packages/primitives/src/create-scroller.ts",
          replace: 'step(held, "expired")',
          with: "undefined",
        },
      ],
      steps: [scrollerPageRun],
    },
    {
      name: "the swallow is not spent by the click",
      why: "The primitive must tell the kernel of the click it swallowed, or every later click is lost.",
      edits: [
        {
          file: "packages/primitives/src/create-scroller.ts",
          replace: '          step(held, "clicked");\n',
          with: "",
        },
      ],
      steps: [scrollerPageRun],
    },
    {
      name: "a scroll that the user stopped finishes",
      why: "The last frame of a scroll the user stopped calls onScrollCancel, not onScrollFinish.",
      edits: [
        {
          file: scrollIntoViewKernel,
          replace: '      if (phase === "stopping") return',
          with: '      if (phase === "stopping" && signal === "frame") return',
        },
      ],
      steps: [scrollIntoViewKernelRun, scrollIntoViewPageRun],
    },
    {
      name: "a cancelled scroll keeps its frame",
      why: "A scroll that ended must ask for no more frames, or the page keeps moving.",
      edits: [
        {
          file: "packages/primitives/src/create-scroll-into-view.ts",
          replace: "        () => cancelAnimationFrame(frame.id),\n",
          with: "",
        },
      ],
      steps: [scrollIntoViewPageRun],
    },
    {
      name: "the model starts a drag at any press",
      why: "The model's rule that only a draggable strip is dragged must fail when a press ignores draggable.",
      edits: [
        {
          file: scroller,
          replace: "  /\\ dragging' = (draggable \\/ dragging)",
          with: "  /\\ dragging' = TRUE",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model: scroller },
          expect: { fail: [{ file: scroller, saying: "aDragStartsAtAPressWhileDraggable" }] },
        },
        scrollerKernelRun,
      ],
    },
    {
      name: "the model lets the user stop a scroll that is not cancelable",
      why: "The model's rule on cancelable must fail when a user's scroll ignores it.",
      edits: [
        {
          file: scrollIntoView,
          replace: 'IF cancelable /\\ phase = "running"',
          with: 'IF phase = "running"',
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model: scrollIntoView },
          expect: {
            fail: [{ file: scrollIntoView, saying: "aScrollThatIsNotCancelableIsNotStopped" }],
          },
        },
        scrollIntoViewKernelRun,
      ],
    },
  ],
});
