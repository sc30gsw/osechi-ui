import { TLA } from "tla";
import {
  openStepOf,
  reportOf,
  showsBeacons,
  stepAfter,
  stepBefore,
} from "#/packages/core/src/tour-states.ts";

type Step = 0 | 1 | 2;
type Marker = "none" | Step;

let mode!: "guided" | "beacon";
let holder!: "tour" | "app" | "refusingApp";
let keepsActive!: boolean;

let active = false;
let step: Step = 0;
let beacon: Marker = "none";
let reported: Marker = "none";
let count: 2 | 3 = 3;
let found = false;
let told = "";

const given = (marker: Marker): number | undefined => (marker === "none" ? undefined : marker);
const marked = (index: number | undefined): Marker =>
  index === undefined ? "none" : (index as Step);

const open = () => marked(openStepOf({ active, mode, step, beacon: given(beacon), count }));
const beaconsShow = () => showsBeacons({ active, mode, beacon: given(beacon) });

const tell = (what: string) => {
  told = `${told}${what} `;
};

const ask = (next: number) => {
  if (next === step) return;
  tell(`change${next}`);
  if (holder !== "refusingApp") step = next as Step;
};

const settle = () => {
  const { closed, opened } = reportOf(given(reported), given(open()));
  if (closed !== undefined) tell(`close${closed}`);
  if (opened !== undefined) tell(`open${opened}`);
  reported = open();
};

const settleAfter = (before: Marker) => {
  const now = open();
  if (now === before) return;
  settle();
  if (now !== "none" && !told.includes(`open${now} `)) throw new Error("aStepThatOpensIsReported");
};

const mustLead = (from: number, to: number | "close") => {
  if (to === "close" ? from < count - 1 : to !== from + 1 || to >= count) {
    throw new Error("goingOnLeadsToTheStepAfterOrEndsTheLastOne");
  }
};

const mustLeadBack = (from: number, to: number) => {
  if (to !== (from === 0 ? 0 : from - 1)) throw new Error("goingBackStopsAtTheFirstStep");
};

const end = () => {
  active = false;
  if (holder === "tour") ask(0);
  beacon = "none";
};

const close = () => {
  if (reported !== "none") tell(`close${reported}`);
  reported = "none";
  beacon = "none";
  tell("ended");
  if (!keepsActive) end();
};

const goTo = (index: number) => {
  if (beacon !== "none" && mode === "beacon") beacon = index as Step;
  ask(index);
};

const takes = (change: () => void) => {
  const before = open();
  told = "";
  change();
  settleAfter(before);
};

export const start = () => {
  if (!active) {
    takes(() => {
      active = true;
    });
  }
};

export const stop = () => {
  if (active) takes(end);
};

export const next = () => {
  if (open() === "none") return;
  takes(() => {
    const from = Number(open());
    const to = stepAfter(from, count);
    mustLead(from, to);
    if (to === "close") close();
    else goTo(to);
  });
};

export const back = () => {
  if (open() === "none" || open() === 0) return;
  takes(() => {
    const from = Number(open());
    const to = stepBefore(from);
    mustLeadBack(from, to);
    goTo(to);
  });
};

export const dismiss = () => {
  if (open() !== "none") takes(close);
};

const arrow = (move: () => void) => {
  if (active && mode === "guided") takes(move);
};

export const arrowNext = () =>
  arrow(() => {
    const to = stepAfter(step, count);
    mustLead(step, to);
    if (to === "close") close();
    else ask(to);
  });

export const arrowBack = () =>
  arrow(() => {
    const to = stepBefore(step);
    mustLeadBack(step, to);
    ask(to);
  });

const pressBeacon = (index: Step) => {
  if (!beaconsShow() || index >= count || (index === 1 && !found)) return;
  takes(() => {
    beacon = index;
    ask(index);
  });
};

export const pressFirstBeacon = () => pressBeacon(0);
export const pressSecondBeacon = () => pressBeacon(1);

export const appWritesTheLastStep = () => {
  if (holder === "tour") return;
  takes(() => {
    step = 2;
  });
};

export const targetComes = () => {
  if (!found) {
    takes(() => {
      found = true;
    });
  }
};

export const targetLeaves = () => {
  if (found) {
    takes(() => {
      found = false;
    });
  }
};

export const lastStepLeaves = () => {
  if (count === 3) {
    takes(() => {
      count = 2;
    });
  }
};

export const lastStepComes = () => {
  if (count === 2) {
    takes(() => {
      count = 3;
    });
  }
};

export const nothingShowsWhileTheTourIsNotActive = () =>
  active || (open() === "none" && !beaconsShow());

export const aShownStepIsOneOfTheSteps = () => {
  const shown = open();
  return shown === "none" || (shown >= 0 && shown < count);
};

export const aTourThatIsOnShowsItsStep = () => {
  const wanted = mode === "guided" ? step : beacon;
  return !active || wanted === "none" || wanted >= count || open() === wanted;
};

export const theBeaconsShowUntilOneIsPressed = () =>
  beaconsShow() === (active && mode === "beacon" && beacon === "none");

export const beaconsAndAStepNeverShowTogether = () => !beaconsShow() || open() === "none";

export const onlyAShownStepIsReportedOpen = () => reported === "none" || reported === open();

export const aTourThatKeepsItsStepStartsAgainAtTheFirst = () =>
  active || holder !== "tour" || step === 0;

type Before = { active: boolean; reported: Marker; found: boolean };

export const aStepReportedOpenIsReportedClosedOnce = TLA.always(
  (before: Before) =>
    before.reported === "none" ||
    before.reported === reported ||
    told.split(`close${before.reported} `).length === 2,
);

export const aStepIsReportedClosedOnlyAfterItWasReportedOpen = TLA.always(
  (before: Before) => before.reported !== "none" || !told.includes("close"),
);

export const aTargetThatComesOrLeavesTellsNothing = TLA.always(
  (before: Before) => before.found === found || told === "",
);
