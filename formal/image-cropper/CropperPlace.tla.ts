import { TLA } from "tla";
import {
  anchorOf,
  type CropPlace,
  firstPlace,
  isSameImage,
  keptPlace,
  offsetAt,
  zoomAsked,
} from "#/packages/core/src/image-cropper-states.ts";

type Name = "A" | "B";
type Zoom = 1 | 2 | 3;

const least = 1;
const most = 3;
const firstZoom = 2;
const mediaWidth = 2;

const pictures = {
  A: { source: "a", width: 1, height: 1 },
  B: { source: "b", width: 1, height: 1 },
} as const;

let mode!: "own" | "takes" | "refuses";
let zoom: Zoom = firstZoom;
let offset = 0;
let turned = false;
let image: "none" | Name = "none";
let last: "none" | Name = "none";
let told: 0 | Zoom = 0;

const roomAt = (at: number) => at - 1;

const within = (value: number, lowest: number, highest: number) =>
  Math.min(highest, Math.max(lowest, value));

const placeNow = () => ({
  at: { x: offset, y: 0 },
  mediaWidth: image === "none" ? 0 : mediaWidth,
});

const keep = (from: ReturnType<typeof placeNow>, place: CropPlace, width: number) => {
  const shown = image === "none" ? 0 : width;
  const room = (roomAt(zoom) * width) / 2;
  const before = { from, offset: from.at, mediaWidth: from.mediaWidth };
  const next = keptPlace(before, place, {
    zoom,
    mediaWidth: shown,
    hold: ({ x, y }) => ({ x: within(x, -room, room), y }),
  });
  if (next.from !== place || (shown > 0 && next.mediaWidth !== shown)) {
    throw new Error("aKeptPlaceNamesWhatItWasKeptFrom");
  }
  return (next.offset.x * mediaWidth) / (next.mediaWidth || mediaWidth) + 0;
};

const staysOnTheImage = (wanted: number) => {
  const expected = image === "none" ? wanted : within(wanted, -roomAt(zoom), roomAt(zoom));
  if (offset !== expected + 0) throw new Error("theImageGoesAsFarAsItFillsTheWindow");
};

const ask = (next: number) => {
  const asked = next as Zoom;
  told = mode === "own" && asked === zoom ? 0 : asked;
  if (mode !== "refuses") zoom = asked;
};

const askFor = (step: 1 | -1) => {
  const next = zoomAsked(zoom + step, least, most);
  if (next !== within(zoom + step, least, most)) throw new Error("aZoomStopsAtItsEnds");
  ask(next);
};

const zoomBy = (step: 1 | -1) => {
  const from = placeNow();
  const had = offset;
  askFor(step);
  offset = keep(from, from, mediaWidth);
  staysOnTheImage(had);
  if (step === 1 && offset !== had) throw new Error("zoomingInNeverMovesTheImage");
};

export const zoomIn = () => zoomBy(1);

export const zoomOut = () => zoomBy(-1);

const pinchBy = (step: 1 | -1) => {
  const from = placeNow();
  const middle = { x: offset + zoom, y: 0 };
  const anchor = anchorOf(middle, { x: offset, y: 0 }, zoom);
  askFor(step);
  const asPlace = keep(from, { middle, anchor }, mediaWidth);
  const asOffset = keep(from, { at: offsetAt(middle, anchor, zoom), mediaWidth }, mediaWidth);
  offset = asPlace;
  if (asPlace !== asOffset) throw new Error("aPinchEndsWhereItWas");
  staysOnTheImage(middle.x - zoom);
  if (step === 1 && offset !== middle.x - zoom) {
    throw new Error("pinchingInKeepsThePlaceUnderTheFingers");
  }
};

export const pinchIn = () => {
  if (image !== "none") pinchBy(1);
};

export const pinchOut = () => {
  if (image !== "none") pinchBy(-1);
};

const panBy = (step: 1 | -1) => {
  const x = offset + step;
  if (Math.abs(x) > roomAt(most)) return;
  const from = placeNow();
  offset = keep(from, { ...from, at: { x, y: 0 } }, mediaWidth);
  told = 0;
  staysOnTheImage(x);
};

export const panLeft = () => panBy(-1);

export const panRight = () => panBy(1);

export const turn = () => {
  turned = !turned;
  told = 0;
};

export const resize = () => {
  if (image === "none") return;
  const from = placeNow();
  const had = offset;
  offset = keep(from, from, mediaWidth * 2);
  told = 0;
  if (offset !== had) throw new Error("aCropperThatGrowsKeepsThePlace");
};

const startAgain = () => {
  const from = placeNow();
  ask(firstZoom);
  offset = keep(from, firstPlace, mediaWidth);
  turned = false;
};

export const load = (name: Name) => {
  const isAnother = last !== "none" && !isSameImage(pictures[last], pictures[name]);
  const from = placeNow();
  const had = offset;
  image = name;
  last = name;
  if (isAnother) {
    startAgain();
    return;
  }
  offset = keep(from, from, mediaWidth);
  told = 0;
  staysOnTheImage(had);
};

export const unload = () => {
  if (image === "none") return;
  const from = placeNow();
  image = "none";
  offset = keep(from, from, mediaWidth);
  told = 0;
};

export const reset = () => {
  startAgain();
  if (offset !== 0) throw new Error("aResetPutsTheImageInTheMiddle");
};

export const everyStateIsKnown = () =>
  zoom >= least && zoom <= most && Math.abs(offset) <= roomAt(most);

export const theImageCoversTheWindow = () => image === "none" || Math.abs(offset) <= roomAt(zoom);

export const aToldZoomIsTheOneItTakes = () => told === 0 || mode === "refuses" || told === zoom;

type Before = {
  zoom: number;
  offset: number;
  turned: boolean;
  image: "none" | Name;
  last: "none" | Name;
};

export const aRefusedZoomChangesNothing = TLA.always(
  (before: Before) => mode !== "refuses" || zoom === before.zoom,
);

export const anotherImageStartsAgain = TLA.always(
  (before: Before) => before.last === "none" || last === before.last || (offset === 0 && !turned),
);

export const theSameImageKeepsWhatWasChosen = TLA.always(
  (before: Before) =>
    before.image !== "none" ||
    image === "none" ||
    before.last !== image ||
    (zoom === before.zoom && turned === before.turned),
);

export const aLoadThatGoesKeepsWhatWasChosen = TLA.always(
  (before: Before) =>
    before.image === "none" ||
    image !== "none" ||
    (zoom === before.zoom && offset === before.offset && turned === before.turned),
);
