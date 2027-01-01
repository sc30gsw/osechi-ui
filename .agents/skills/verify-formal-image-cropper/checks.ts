import { skillChecks } from "#/scripts/skill-checks.ts";

const gesture = "formal/image-cropper/CropperGesture.tla.ts";
const place = "formal/image-cropper/CropperPlace.tla.ts";
const kernel = "packages/core/src/image-cropper-states.ts";
const page = "packages/core/tests/image-cropper-model.browser.test.tsx";
const gestureOnThePage =
  "every step the cropper gesture model takes, from every state, moves the image, the window or its corner, or zooms, as the model says: resizable true";
const placeOnThePage =
  "every step the cropper place model takes, from every state, gives the zoom, the offset, the rotation and the callback the model says: own";

type Edit = { readonly file: string; readonly replace: string; readonly with: string };

const ruleBreak = (
  model: typeof gesture | typeof place,
  rule: string,
  name: string,
  why: string,
  edit: Edit,
) => ({
  name,
  why,
  edits: [edit],
  steps: [
    { run: { tool: "tlc" as const, model }, expect: { fail: [{ file: model, saying: rule }] } },
  ],
});

const pageBreak = (test: string, name: string, why: string, edit: Edit) => ({
  name,
  why,
  edits: [edit],
  steps: [
    {
      run: { tool: "vitest" as const, files: [page] },
      expect: { fail: [{ file: page, test }] },
    },
  ],
});

export default skillChecks({
  run: [
    { tool: "tlc", model: gesture },
    { tool: "tlc", model: place },
    { tool: "vitest", files: ["tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    ruleBreak(
      gesture,
      "aLiftLeavesTheOtherFinger",
      "the finger that stays after a pinch taps",
      "Lifting one finger of a pinch and then the other must not send the image to the middle.",
      {
        file: kernel,
        replace: 'kind: "drag", held: left, still: false',
        with: 'kind: "drag", held: left, still: true',
      },
    ),
    ruleBreak(
      gesture,
      "aPressStartsAGestureOrJoinsTheOtherFinger",
      "a mouse joins a finger",
      "Only two fingers pinch. A mouse button that goes down beside a finger must not zoom the image.",
      {
        file: kernel,
        replace: 'gesture.kind === "drag" && touch && gesture.held.touch',
        with: 'gesture.kind === "drag" && gesture.held.touch',
      },
    ),
    ruleBreak(
      gesture,
      "aLiftLeavesTheOtherFinger",
      "a drag ends when another pointer is let go",
      "A pointer that the gesture does not hold must change nothing.",
      {
        file: kernel,
        replace: "  if (!holds(gesture, pointer)) return gesture;\n",
        with: "",
      },
    ),
    ruleBreak(
      gesture,
      "aFixedWindowStays",
      "the model lets a fixed window be gripped",
      "The model's rule on a fixed window must fail when a press can hold it.",
      {
        file: gesture,
        replace: '  if (!resizable && grip !== "image") return;\n',
        with: "",
      },
    ),
    ruleBreak(
      place,
      "theImageGoesAsFarAsItFillsTheWindow",
      "an image that is zoomed out stays where it was",
      "The image must fill the window at every zoom.",
      {
        file: kernel,
        replace: "offset: hold(rescaled(before.offset, before.mediaWidth, mediaWidth)),",
        with: "offset: rescaled(before.offset, before.mediaWidth, mediaWidth),",
      },
    ),
    ruleBreak(
      place,
      "theImageGoesAsFarAsItFillsTheWindow",
      "a pinch zooms around the middle of the image",
      "The place between two fingers that go apart must stay between them.",
      {
        file: kernel,
        replace: "return { x: x - anchor.x * zoom, y: y - anchor.y * zoom };",
        with: "return { x: x - anchor.x, y: y - anchor.y };",
      },
    ),
    ruleBreak(
      place,
      "aRefusedZoomChangesNothing",
      "the model zooms although the app refuses",
      "The model's rule on a refused zoom must fail when the zoom changes anyway.",
      {
        file: place,
        replace: '  if (mode !== "refuses") zoom = asked;\n',
        with: "  zoom = asked;\n",
      },
    ),
    ruleBreak(
      place,
      "anotherImageStartsAgain",
      "the model keeps the rotation for another image",
      "The model's rule on another image must fail when it starts turned.",
      {
        file: place,
        replace: "  offset = keep(from, firstPlace, mediaWidth);\n  turned = false;\n",
        with: "  offset = keep(from, firstPlace, mediaWidth);\n",
      },
    ),
    ruleBreak(
      place,
      "theSameImageKeepsWhatWasChosen",
      "the model starts again when the same image comes back",
      "The model's rule on the same image must fail when every load resets the crop.",
      {
        file: place,
        replace: 'last !== "none" && !isSameImage(pictures[last], pictures[name])',
        with: 'last !== "none"',
      },
    ),
    ruleBreak(
      place,
      "aLoadThatGoesKeepsWhatWasChosen",
      "the model turns the image back as it goes",
      "The model's rule on an image that goes must fail when the rotation goes with it.",
      {
        file: place,
        replace: '  image = "none";\n  offset = keep(from, from, mediaWidth);\n',
        with: '  image = "none";\n  turned = false;\n  offset = keep(from, from, mediaWidth);\n',
      },
    ),
    pageBreak(
      gestureOnThePage,
      "a drag ends as a tap",
      "A pointer that travelled must not send the image to the middle as it is let go.",
      {
        file: "packages/core/src/create-cropper-gesture.ts",
        replace:
          "      if (distanceOf(travelled) > tapReach) gesture = movedFar(from, event.pointerId);\n",
        with: "",
      },
    ),
    pageBreak(
      placeOnThePage,
      "another image keeps the zoom and the rotation of the one before",
      "A new photo starts from the first zoom, unmoved and unturned.",
      {
        file: "packages/core/src/create-image-cropper.ts",
        replace: "      if (isAnother) reset();\n",
        with: "",
      },
    ),
  ],
});
