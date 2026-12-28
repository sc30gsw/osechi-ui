import {
  classOnThePart,
  hearsHandler,
  idOnThePart,
  idToldTheSdk,
  stopsDispatch,
} from "#/packages/core/src/seam-states.ts";

type Click = "none" | "pass" | "prevent";
type Handler = "consumer" | "component" | "sdk";

let styledId!: "none" | "styled";
let componentId!: "none" | "component";
let sdkId!: "none" | "sdk";
let styledClick!: Click;
let componentClick!: Click;
let sdkClick!: Click;
let alreadyPrevented!: boolean;
let toldId = "none";
let partId = "none";
let partClass = "none";
let ran: Handler[] = [];
let decided = false;

const given = (id: string) => (id === "none" ? undefined : id);

const shown = (id: unknown) => (typeof id === "string" ? id : "none");

const clicksInOrder = (): readonly (readonly [Handler, Click])[] => [
  ["consumer", styledClick],
  ["component", componentClick],
  ["sdk", sdkClick],
];

const dispatched = () => {
  const heard: Handler[] = [];
  let prevented = alreadyPrevented;
  let stopped = false;
  for (const [handler, click] of clicksInOrder()) {
    if (click === "none" || !hearsHandler(handler === "sdk", prevented, stopped)) continue;
    heard.push(handler);
    const after = prevented || click === "prevent";
    stopped ||= stopsDispatch(prevented, after);
    prevented = after;
  }
  return heard;
};

export const bind = () => {
  if (decided) return;
  decided = true;
  toldId = shown(idToldTheSdk(given(styledId), given(componentId)));
  partId = shown(idOnThePart(given(styledId), given(componentId), given(sdkId)));
  partClass = shown(classOnThePart("ours"));
  ran = dispatched();
};

const firstGiven = (ids: readonly string[]) => ids.find((id) => id !== "none") ?? "none";

export const theSdkIsToldTheConsumerElseTheComponent = () =>
  !decided || toldId === firstGiven([styledId, componentId]);

export const thePartTakesTheFirstIdGiven = () =>
  !decided || partId === firstGiven([styledId, componentId, sdkId]);

export const theClassIsOursAlone = () => !decided || partClass === "ours";

const expectedToRun = () => {
  const bound = clicksInOrder().filter(([, click]) => click !== "none");
  if (alreadyPrevented) return bound.filter(([handler]) => handler !== "sdk");
  const preventing = bound.findIndex(([, click]) => click === "prevent");
  return preventing === -1 ? bound : bound.slice(0, preventing + 1);
};

export const handlersRunInOrderUntilOnePrevents = () => {
  const expected = expectedToRun().map(([handler]) => handler);
  return (
    !decided || (ran.length === expected.length && ran.every((each, at) => each === expected[at]))
  );
};

export const theSdkNeverHearsAPreventedEvent = () =>
  !decided || !alreadyPrevented || !ran.includes("sdk");
