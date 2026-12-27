import { type FormalModel, formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const { imageCropperGesture: gesture, imageCropperPlace: place } = formalModels;
const kernel = "packages/core/src/image-cropper-states.ts";
const differential = "tests/formal-image-cropper-differential.test.ts";
const page = "packages/core/tests/image-cropper-model.browser.test.tsx";
const gestureReplay = {
  file: differential,
  test: "the cropper gesture model takes, from each state it reaches, the step that pressed, movedFar, motionOf, holds, lifted and isTap give",
};
const placeReplay = {
  file: differential,
  test: "the cropper place model takes, from each state it reaches, the step that zoomAsked, keptPlace, anchorOf, offsetAt, firstPlace and isSameImage give",
};
const gestureOnThePage = {
  file: page,
  test: "every step the cropper gesture model takes, from every state, moves the image, the window or its corner, or zooms, as the model says: resizable true",
};
const placeOnThePage = {
  file: page,
  test: "every step the cropper place model takes, from every state, gives the zoom, the offset, the rotation and the callback the model says: own",
};

const modelBreak = (
  model: FormalModel,
  name: string,
  why: string,
  replace: string,
  by: string,
  saying: string,
) => ({
  name,
  why,
  edits: [{ file: model, replace, with: by }],
  steps: [{ run: { tool: "tlc" as const, model }, expect: { fail: [{ file: model, saying }] } }],
});

const codeBreak = (
  name: string,
  why: string,
  edit: { file: string; replace: string; with: string },
  test: { file: string; test: string },
) => ({
  name,
  why,
  edits: [edit],
  steps: [{ run: { tool: "vitest" as const, files: [test.file] }, expect: { fail: [test] } }],
});

export default skillChecks({
  run: [
    { tool: "tlc", model: gesture },
    { tool: "tlc", model: place },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts", page] },
  ],
  breaks: [
    codeBreak(
      "the finger that stays after a pinch taps",
      "Lifting one finger of a pinch and then the other must not send the image to the middle.",
      {
        file: kernel,
        replace: 'kind: "drag", held: left, still: false',
        with: 'kind: "drag", held: left, still: true',
      },
      gestureReplay,
    ),
    codeBreak(
      "an image that is zoomed out stays where it was",
      "The image must fill the window at every zoom.",
      {
        file: kernel,
        replace: "offset: hold(rescaled(before.offset, before.mediaWidth, mediaWidth)),",
        with: "offset: rescaled(before.offset, before.mediaWidth, mediaWidth),",
      },
      placeReplay,
    ),
    codeBreak(
      "a drag ends as a tap",
      "A pointer that travelled must not send the image to the middle as it is let go.",
      {
        file: "packages/core/src/create-cropper-gesture.ts",
        replace:
          "      if (distanceOf(travelled) > tapReach) gesture = movedFar(from, event.pointerId);\n",
        with: "",
      },
      gestureOnThePage,
    ),
    codeBreak(
      "another image keeps the zoom and the rotation of the one before",
      "A new photo starts from the first zoom, unmoved and unturned.",
      {
        file: "packages/core/src/create-image-cropper.ts",
        replace: "      if (isAnother) reset();\n",
        with: "",
      },
      placeOnThePage,
    ),
    modelBreak(
      gesture,
      "the model lets a mouse join a pinch",
      "The model's rule on the fingers of a pinch must fail when any second pointer joins.",
      "{p, first} = Fingers\n",
      "p # first\n",
      "Invariant aPinchHoldsBothFingers is violated",
    ),
    modelBreak(
      gesture,
      "the model pinches with one finger",
      "The model's rule that a pinch is two fingers must fail when the second is not kept.",
      "                /\\ second' = p\n",
      "                /\\ second' = Free\n",
      "Invariant aPinchIsTwoFingers is violated",
    ),
    modelBreak(
      gesture,
      "the model keeps a pinch still",
      "The model's rule that a pinch is no tap must fail when the second finger leaves the first one still.",
      "                /\\ secondMoves' = Moves(grip)\n                /\\ still' = FALSE\n",
      "                /\\ secondMoves' = Moves(grip)\n                /\\ still' = still\n",
      "Invariant aPinchIsNoTap is violated",
    ),
    modelBreak(
      gesture,
      "the model lets a fixed window be gripped",
      "The model's rule on a fixed window must fail when a press can hold it.",
      'IF resizable THEN {"image", "window", "corner"} ELSE {"image"}',
      '{"image", "window", "corner"}',
      "Invariant aFixedWindowStays is violated",
    ),
    modelBreak(
      gesture,
      "the model ends a drag when another pointer is let go",
      "The model's rule on a stray pointer must fail when any release ends the gesture.",
      "  /\\ IF ~Holds(p)\n",
      "  /\\ IF FALSE\n",
      "Action property aStrayPointerChangesNothing is violated",
    ),
    modelBreak(
      gesture,
      "the model calls a press that travelled a tap",
      "The model's rule on a tap must fail when every release is one.",
      "IF taps /\\ still /\\ Holds(p)",
      "IF taps /\\ Holds(p)",
      "Action property aTapIsAPressThatStayed is violated",
    ),
    modelBreak(
      place,
      "the model leaves the image where it was as it zooms out",
      "The model's rule that the image fills the window must fail when a zoom does not hold it.",
      "  /\\ offset' = HeldAt(offset, zoom', image)\n",
      "  /\\ offset' = offset\n",
      "Invariant theImageCoversTheWindow is violated",
    ),
    modelBreak(
      place,
      "the model zooms although the app refuses",
      "The model's rule on a refused zoom must fail when the zoom changes anyway.",
      '(IF mode = "refuses" THEN zoom ELSE asked)',
      "asked",
      "Action property aRefusedZoomChangesNothing is violated",
    ),
    modelBreak(
      place,
      "the model sends the image to a side as it zooms in",
      "The model's rule on zooming in must fail when the image does not stay.",
      "  /\\ offset' = HeldAt(offset, zoom', image)\n",
      "  /\\ offset' = HeldAt(Room(Most), zoom', image)\n",
      "Action property zoomingInNeverMovesTheImage is violated",
    ),
    modelBreak(
      place,
      "the model zooms a pinch around the middle of the image",
      "The model's rule on a pinch must fail when the place under the fingers moves.",
      "  /\\ offset' = HeldAt(offset + zoom - zoom', zoom', image)\n",
      "  /\\ offset' = HeldAt(offset + 0, zoom', image)\n",
      "Action property pinchingInKeepsThePlaceUnderTheFingers is violated",
    ),
    modelBreak(
      place,
      "the model keeps the rotation for another image",
      "The model's rule on another image must fail when it starts turned.",
      "            /\\ offset' = 0\n            /\\ turned' = FALSE\n",
      "            /\\ offset' = 0\n            /\\ turned' = turned\n",
      "Action property anotherImageStartsAgain is violated",
    ),
    modelBreak(
      place,
      "the model starts again when the same image comes back",
      "The model's rule on the same image must fail when every load resets the crop.",
      'IF last \\notin {"none", next}',
      'IF last # "none"',
      "Action property theSameImageKeepsWhatWasChosen is violated",
    ),
    modelBreak(
      place,
      "the model turns the image back as it goes",
      "The model's rule on an image that goes must fail when the rotation goes with it.",
      "  /\\ image' = \"none\"\n  /\\ told' = Nothing\n  /\\ UNCHANGED <<mode, zoom, offset, turned, last>>",
      "  /\\ image' = \"none\"\n  /\\ told' = Nothing\n  /\\ turned' = FALSE\n  /\\ UNCHANGED <<mode, zoom, offset, last>>",
      "Action property aLoadThatGoesKeepsWhatWasChosen is violated",
    ),
  ],
});
