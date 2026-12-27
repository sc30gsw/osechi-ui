import {
  anchorOf,
  type CropperGesture,
  type CropperGrip,
  type CropperImage,
  type CropPlace,
  firstPlace,
  holds,
  isSameImage,
  isTap,
  keptPlace,
  type KeptPlace,
  lifted,
  motionOf,
  movedFar,
  noGesture,
  offsetAt,
  pressed,
  zoomAsked,
} from "#/packages/core/src/image-cropper-states.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, numberIn, stringIn, type Vars } from "#/scripts/formal/tla-value.ts";

const inGesture = "CropperGesture";
const inPlace = "CropperPlace";
const mouse = 1;
const pointers = [mouse, 2, 3] as const;
const free = 0;

const firstZoom = 2;
const leastZoom = 1;
const mostZoom = 3;
const mediaWidth = 2;

function movesIn(value: string): "image" | "window" {
  if (value === "image" || value === "window") return value;
  throw new Error(`${inGesture}: ${value} moves nothing.`);
}

function gestureOf(vars: Vars): CropperGesture {
  const first = numberIn(vars.first, inGesture);
  const second = numberIn(vars.second, inGesture);
  const held = (pointer: number, moves: string) => ({
    pointer,
    touch: pointer !== mouse,
    moves: movesIn(moves),
  });
  const kind = stringIn(vars.kind, inGesture);
  if (kind === "none") return noGesture;
  if (kind === "resize") return { kind, pointer: first };
  const one = held(first, stringIn(vars.firstMoves, inGesture));
  if (kind === "pinch") {
    return { kind, held: [one, held(second, stringIn(vars.secondMoves, inGesture))] };
  }
  return { kind: "drag", held: one, still: booleanIn(vars.still, inGesture) };
}

function varsOfGesture(gesture: CropperGesture): Vars {
  const none = { first: free, second: free, firstMoves: "none", secondMoves: "none", still: false };
  switch (gesture.kind) {
    case "none":
      return { kind: "none", ...none };
    case "resize":
      return { kind: "resize", ...none, first: gesture.pointer };
    case "drag": {
      const { held, still } = gesture;
      return { kind: "drag", ...none, first: held.pointer, firstMoves: held.moves, still };
    }
    case "pinch": {
      const [first, second] = gesture.held;
      return {
        kind: "pinch",
        first: first.pointer,
        second: second.pointer,
        firstMoves: first.moves,
        secondMoves: second.moves,
        still: false,
      };
    }
  }
}

export function cropperGestureSuccessors(vars: Vars, press = pressed): Successor[] {
  const resizable = booleanIn(vars.resizable, inGesture);
  const gesture = gestureOf(vars);
  const grips: readonly CropperGrip[] = resizable ? ["image", "window", "corner"] : ["image"];
  const step = (label: string, next: CropperGesture, does = "nothing"): Successor => ({
    label,
    to: { resizable, ...varsOfGesture(next), does },
  });
  return [
    ...pointers.flatMap((pointer) => {
      const does = motionOf(gesture, pointer);
      const left = holds(gesture, pointer) ? lifted(gesture, pointer) : gesture;
      return [
        ...grips.map((on) =>
          step(`press_${pointer}`, press(gesture, { pointer, touch: pointer !== mouse, on })),
        ),
        step(`nudge_${pointer}`, gesture, does),
        step(`pull_${pointer}`, movedFar(gesture, pointer), does),
        step(`release_${pointer}`, left, isTap(gesture, pointer) ? "tap" : "nothing"),
        step(`cancel_${pointer}`, left),
      ];
    }),
    step("drop", noGesture),
  ];
}

const pictures: Readonly<Record<string, CropperImage>> = {
  A: { source: "a", width: 1, height: 1 },
  B: { source: "b", width: 1, height: 1 },
};

export function cropperPlaceSuccessors(vars: Vars, keep = keptPlace): Successor[] {
  const mode = stringIn(vars.mode, inPlace);
  const zoom = numberIn(vars.zoom, inPlace);
  const image = stringIn(vars.image, inPlace);
  const last = stringIn(vars.last, inPlace);
  const from: CropPlace = {
    at: { x: numberIn(vars.offset, inPlace), y: 0 },
    mediaWidth: image === "none" ? 0 : mediaWidth,
  };
  const before: KeptPlace = { from, offset: from.at, mediaWidth: from.mediaWidth };

  const kept = (shown: string, at: number, width: number, place: CropPlace = from) => {
    const room = ((at - 1) * width) / 2;
    const next = keep(before, place, {
      zoom: at,
      mediaWidth: shown === "none" ? 0 : width,
      hold: ({ x, y }) => ({ x: Math.min(room, Math.max(-room, x)), y }),
    });
    return (next.offset.x * mediaWidth) / (next.mediaWidth || mediaWidth);
  };
  const asked = (next: number) => ({
    zoom: mode === "refuses" ? zoom : next,
    told: mode === "own" && next === zoom ? 0 : next,
  });
  const zoomedBy = (step: number) => {
    const next = zoomAsked(zoom + step, leastZoom, mostZoom) ?? zoom;
    const to = asked(next);
    return { ...vars, ...to, offset: kept(image, to.zoom, mediaWidth) };
  };
  const pinchedBy = (step: number): Successor[] => {
    if (image === "none") return [];
    const to = asked(zoomAsked(zoom + step, leastZoom, mostZoom) ?? zoom);
    const middle = { x: from.at.x + zoom, y: 0 };
    const anchor = anchorOf(middle, from.at, zoom);
    const places: readonly CropPlace[] = [
      { middle, anchor },
      { at: offsetAt(middle, anchor, to.zoom), mediaWidth },
    ];
    return places.map((place) => ({
      label: step < 0 ? "pinchOut" : "pinchIn",
      to: { ...vars, ...to, offset: kept(image, to.zoom, mediaWidth, place) },
    }));
  };
  const pannedBy = (step: number): Successor[] => {
    const x = from.at.x + step;
    if (Math.abs(x) >= mostZoom) return [];
    const place = { at: { x, y: 0 }, mediaWidth: from.mediaWidth };
    const to = { ...vars, told: 0, offset: kept(image, zoom, mediaWidth, place) };
    return [{ label: step < 0 ? "panLeft" : "panRight", to }];
  };
  const begun = asked(firstZoom);
  const started = {
    ...begun,
    offset: kept(image, begun.zoom, mediaWidth, firstPlace),
    turned: false,
  };
  const loaded = (next: string) => {
    const isAnother = last !== "none" && !isSameImage(pictures[last], pictures[next]);
    const to = isAnother ? started : { told: 0, offset: kept(next, zoom, mediaWidth) };
    return { ...vars, ...to, image: next, last: next };
  };
  const wider = mediaWidth * 2;
  const whileShown: Successor[] =
    image === "none"
      ? []
      : [
          { label: "resize", to: { ...vars, told: 0, offset: kept(image, zoom, wider) } },
          {
            label: "unload",
            to: { ...vars, told: 0, image: "none", offset: kept("none", zoom, 0) },
          },
        ];
  return [
    { label: "zoomIn", to: zoomedBy(1) },
    { label: "zoomOut", to: zoomedBy(-1) },
    ...pinchedBy(1),
    ...pinchedBy(-1),
    ...pannedBy(-1),
    ...pannedBy(1),
    { label: "turn", to: { ...vars, told: 0, turned: !booleanIn(vars.turned, inPlace) } },
    ...whileShown,
    { label: "load_A", to: loaded("A") },
    { label: "load_B", to: loaded("B") },
    { label: "reset", to: { ...vars, ...started } },
  ];
}
