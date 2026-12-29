import {
  autoplayAfter,
  type AutoplaySignal,
} from "#/packages/carousel/src/internal-autoplay-states.ts";

const count = 3;

let calm!: boolean;
let interactionEnds!: boolean;
let focusStops!: boolean;
let lastEnds!: boolean;
let on!: boolean;
let playing!: boolean;
let resumes = false;
let over = false;
let down = false;
let focus: "outside" | "control" | "slide" = "outside";
let index = 0;

if (playing !== (on && !calm)) process.exit();

const isHeldByFocus = () => focus === "slide" && focusStops;

const hear = (signal: AutoplaySignal) => {
  const before = { playing, resumes, pressed: down, focused: isHeldByFocus() };
  const next = autoplayAfter(signal, before, {
    stopOnInteraction: interactionEnds,
    stopOnFocusIn: focusStops,
  });
  playing = next.playing;
  resumes = next.resumes;
  return next;
};

const ask = (plays: boolean) => {
  playing = plays;
  resumes = false;
};

export const wait = () => {
  const moves = playing && !over;
  index = moves ? (index + 1) % count : index;
  playing = playing && !(moves && lastEnds && index === count - 1);
};

export const pointerEnters = () => {
  if (over) return;
  over = true;
};

export const pointerLeaves = () => {
  if (!over || down) return;
  over = false;
};

const isHolding = (holds: { pressed: boolean; focused: boolean }) => {
  if (holds.pressed !== down || holds.focused !== isHeldByFocus()) {
    throw new Error("itKnowsWhatHoldsTheSlides");
  }
};

export const pressSlide = () => {
  if (!over || down) return;
  const wasPlaying = playing;
  const resumed = resumes;
  const holds = hear("press");
  down = true;
  isHolding(holds);
  if (playing) throw new Error("aPressOnTheSlidesStopsThem");
  if (resumes !== (wasPlaying ? !interactionEnds : resumed)) {
    throw new Error("whatAPressStoppedResumesUnlessItEnds");
  }
};

const letGo = (signal: "release" | "blur", isStillHeld: boolean) => {
  const wasPlaying = playing;
  const resumed = resumes;
  const holds = hear(signal);
  if (playing !== (wasPlaying || (resumed && !isStillHeld))) {
    throw new Error("theSlidesGoOnOnceNothingHoldsThem");
  }
  if (resumes !== (resumed && isStillHeld)) throw new Error("theyWaitWhileSomethingHoldsThem");
  return holds;
};

export const releaseSlide = () => {
  if (!down) return;
  const holds = letGo("release", isHeldByFocus());
  down = false;
  isHolding(holds);
};

export const tabToControl = () => {
  if (focus !== "outside") return;
  focus = "control";
};

export const tabToSlide = () => {
  if (focus !== "control") return;
  const before = { playing, resumes };
  const holds = hear("focus");
  focus = "slide";
  isHolding(holds);
  if (playing !== (before.playing && !focusStops)) {
    throw new Error("focusFromTheKeyboardStopsTheSlidesWhenAsked");
  }
  if (resumes !== (before.playing && focusStops ? !interactionEnds : before.resumes)) {
    throw new Error("whatTheFocusStoppedResumesUnlessItEnds");
  }
};

export const tabOut = () => {
  if (focus !== "slide") return;
  const holds = letGo("blur", down);
  focus = "outside";
  isHolding(holds);
};

export const pressNext = () => {
  if (down) return;
  if (index < count - 1) index += 1;
};

export const pressPlayControl = () => {
  if (!on || down) return;
  ask(!playing);
};

export const callPlay = () => {
  playing = on || playing;
  resumes = resumes && !on;
};

export const callStop = () => ask(false);

export const switchAutoplay = () => {
  on = !on;
  ask(on && !calm);
};

export const whatPlaysHasAControlThatStopsIt = () => !playing || on;

export const onlyWhatStandsStillWaitsToResume = () =>
  !resumes || (on && !playing && !interactionEnds && (down || focus === "slide"));

export const theSlidesStayInRange = () => index >= 0 && index < count;
