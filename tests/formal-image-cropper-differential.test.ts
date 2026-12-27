import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { pressed } from "#/packages/core/src/image-cropper-states.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import {
  cropperGestureSuccessors,
  cropperPlaceSuccessors,
} from "#/tests/support/formal-image-cropper-successors.ts";

const { imageCropperGesture, imageCropperPlace } = formalModels;
const graphs = {
  gesture: checkedGraph(imageCropperGesture),
  place: checkedGraph(imageCropperPlace),
};

test(
  "TLC passes CropperGesture and CropperPlace and reaches 66 and 631 states: a mouse and two fingers that press, move, let go and are cancelled, and a crop that is zoomed, pinched, moved, turned, resized, reset and given another image",
  { tags: ["rule:restated-model-image-cropper-tied"] },
  async () => {
    expect((await graphs.gesture).states.size).toBe(66);
    expect((await graphs.place).states.size).toBe(631);
  },
);

test(
  "the cropper gesture model takes, from each state it reaches, the step that pressed, movedFar, motionOf, holds, lifted and isTap give",
  { tags: ["rule:restated-model-image-cropper-tied"] },
  async () => {
    expect(
      disagreementsOf(await graphs.gesture, imageCropperGesture, cropperGestureSuccessors),
    ).toEqual([]);
  },
);

test(
  "the cropper place model takes, from each state it reaches, the step that zoomAsked, keptPlace, anchorOf, offsetAt, firstPlace and isSameImage give",
  { tags: ["rule:restated-model-image-cropper-tied"] },
  async () => {
    expect(disagreementsOf(await graphs.place, imageCropperPlace, cropperPlaceSuccessors)).toEqual(
      [],
    );
  },
);

test(
  "TLC refuses a mouse that joins a pinch, and the model disagrees with a kernel that lets it",
  { tags: ["rule:restated-model-image-cropper-tied"] },
  async () => {
    const guard = "{p, first} = Fingers\n";
    const source = readFileSync(join(repositoryRoot, imageCropperGesture), "utf8");
    expect(source).toContain(guard);
    const broken = await runTlc(imageCropperGesture, {
      source: source.replace(guard, "p # first\n"),
    });
    const anyJoins = (vars: Parameters<typeof cropperGestureSuccessors>[0]) =>
      cropperGestureSuccessors(vars, (gesture, press) =>
        pressed(
          gesture.kind === "drag"
            ? { ...gesture, held: { ...gesture.held, touch: true } }
            : gesture,
          {
            ...press,
            touch: true,
          },
        ),
      );

    expect(broken.rule).toBe("aPinchHoldsBothFingers");
    expect(disagreementsOf(await graphs.gesture, imageCropperGesture, anyJoins)).not.toEqual([]);
  },
);
