import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/color-scheme-toggle/ColorSchemeToggle.tla.ts";
const kernel = "packages/animated/src/internal-covered-press.ts";
const changer = "packages/animated/src/internal-scheme-changer.ts";
const circle = "packages/animated/src/internal-circle.ts";
const covered = "packages/animated/src/internal-covered-presses.ts";
const replay = "packages/animated/tests/color-scheme-toggle-model.browser.test.tsx";
const page = "packages/animated/tests/color-scheme-toggle.browser.test.tsx";
const everyStep =
  "the toggle takes every step of the model's state graph, and shows the scheme the model says";
const pressAgain =
  "a click on the button while the circle grows counts, and the button keeps the focus";
const spreads =
  "a press spreads the new scheme from the middle of the button for as long as transitionDuration says";
const heldAndLetGoBeside =
  "a press that is held until the circle has ended and let go beside the button changes nothing";
const rightButton =
  "a click of the right button of the mouse on the picture over the button is not held";
const middleOffThePage =
  "a click on the part of the button that is seen counts while the circle grows, when its middle is off the page";
const atRestAgain = "once the circle has ended, a press on the button captures no pointer";
const secondCircle = "a click counts while a second circle grows that replaced the first";
const draggedOn =
  "a drag that starts beside the button and ends on it while the circle grows changes nothing";
const letGoBeside =
  "a press that is let go beside the button while the circle grows changes nothing";
const coveredByAnother =
  "a click while the circle grows on something that lies over the button changes nothing";
const inAPopover =
  "a popover that holds the button stays open when the button is clicked or tapped while the circle grows";

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;
const pageRun = (file: string, test: string) =>
  ({
    run: { tool: "vitest", files: [file] },
    expect: { fail: [{ file, test }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [replay, page] },
  ],
  breaks: [
    {
      name: "a press while the circle grows is lost",
      why: "The picture of the page covers the button, so a press on it has to be handed on.",
      edits: [
        {
          file: kernel,
          replace: "return press.covered || press.held;",
          with: "return false;",
        },
      ],
      steps: [modelRun("theLastPressWins"), pageRun(page, pressAgain)],
    },
    {
      name: "a change does not tell that a picture will cover the button",
      why: "The component would not listen for the presses on the picture.",
      edits: [
        {
          file: changer,
          replace: "    presses.cover(button, click);\n",
          with: "",
        },
      ],
      steps: [pageRun(replay, everyStep)],
    },
    {
      name: "a press that is held when the circle ends is heard no more",
      why: "The button has captured the pointer, so it would take a press that is let go anywhere on the page.",
      edits: [
        {
          file: kernel,
          replace: "return press.covered || press.held;",
          with: "return press.covered;",
        },
      ],
      steps: [modelRun("aHeldPressIsHeard"), pageRun(page, heldAndLetGoBeside)],
    },
    {
      name: "a circle that ended is taken to cover the page",
      why: "The component would go on listening to the whole page.",
      edits: [
        {
          file: kernel,
          replace: 'if (event === "uncover") return { covered: false, held: press.held };',
          with: 'if (event === "uncover") return press;',
        },
      ],
      steps: [modelRun("theCoverIsKnown")],
    },
    {
      name: "a pointer that goes down beside the button is held",
      why: "A drag that ends on the button is no press of it.",
      edits: [
        {
          file: kernel,
          replace: 'held: event === "down" }',
          with: 'held: event !== "release" }',
        },
      ],
      steps: [modelRun("onlyAPressOverTheButtonIsHeld"), pageRun(page, draggedOn)],
    },
    {
      name: "the end of a circle is not told",
      why: "The component would go on listening to the whole page, and capture the pointer.",
      edits: [
        {
          file: changer,
          replace: "      if (transition === newest) presses.uncover();\n",
          with: "",
        },
      ],
      steps: [pageRun(page, atRestAgain)],
    },
    {
      name: "a circle that a newer one replaced ends the newer one",
      why: "A press while the newer circle grows would be lost.",
      edits: [
        {
          file: changer,
          replace: "if (transition === newest) presses.uncover();",
          with: "presses.uncover();",
        },
      ],
      steps: [pageRun(page, secondCircle)],
    },
    {
      name: "a press that starts beside the button counts",
      why: "Only a press over the button is a press on it.",
      edits: [
        {
          file: covered,
          replace: "isOnTheButton && isOver(button, event);",
          with: "isOnTheButton;",
        },
      ],
      steps: [pageRun(page, draggedOn)],
    },
    {
      name: "a press that is let go beside the button counts",
      why: "At rest a button does not take such a press either.",
      edits: [
        {
          file: covered,
          replace: "const isOnTheButton = isOver(button, event);",
          with: "const isOnTheButton = true;",
        },
      ],
      steps: [pageRun(page, letGoBeside)],
    },
    {
      name: "a press on something that lies over the button counts",
      why: "The button was not what the user saw and pressed.",
      edits: [
        {
          file: covered,
          replace: "isFromAPointer(click) || isOnTop(button)",
          with: "true",
        },
      ],
      steps: [pageRun(page, coveredByAnother)],
    },
    {
      name: "the right button of the mouse is held",
      why: "It makes no click, so the component would go on listening to the page.",
      edits: [
        {
          file: covered,
          replace: "event.button === 0 && ",
          with: "",
        },
      ],
      steps: [pageRun(page, rightButton)],
    },
    {
      name: "a click is asked what lies at the middle of the button",
      why: "The middle can be off the page while the user clicks the part that is seen.",
      edits: [
        {
          file: covered,
          replace: "isFromAPointer(click) || isOnTop(button)",
          with: "isOnTop(button)",
        },
      ],
      steps: [pageRun(page, middleOffThePage)],
    },
    {
      name: "the page hears the press that is handed on",
      why: "A popover that holds the button would take it for a press outside and close.",
      edits: [
        {
          file: covered,
          replace: "if (isHeldOnTheCover(event)) event.stopImmediatePropagation();",
          with: "void event;",
        },
      ],
      steps: [pageRun(page, inAPopover)],
    },
    {
      name: "the circle takes the time of the browser",
      why: "The circle has to take the time that transitionDuration gives.",
      edits: [
        {
          file: circle,
          replace: '{ duration, easing: "ease-in-out"',
          with: '{ duration: 250, easing: "ease-in-out"',
        },
      ],
      steps: [pageRun(page, spreads)],
    },
  ],
});
