import { TLA } from "tla";
import {
  restingTooltip,
  type TooltipAsk,
  tooltipAfter,
  tooltipEvents,
  type TooltipSettings,
  type TooltipState,
} from "#/packages/core/src/tooltip-states.ts";

type Events = "hover and focus" | "hover" | "focus" | "click" | "none";
type Wait = "nothing" | "open" | "close";

let opened!: boolean;
let waits: Wait = "nothing";
let dismissed = false;
let disabled = false;
let over = false;
let focused = false;
let controlled!: boolean;
let events!: Events;
let openDelays!: boolean;
let closeDelays!: boolean;
let escapeCloses!: boolean;
let outsideCloses!: boolean;

const eventsNow = () => {
  if (events === "hover and focus") return tooltipEvents({});
  if (events === "hover") return tooltipEvents({ focus: false });
  if (events === "focus") return tooltipEvents({ hover: false });
  if (events === "click") return tooltipEvents({ click: true, hover: true, focus: true });
  return tooltipEvents({ hover: false, focus: false });
};

const onHover = () => events === "hover and focus" || events === "hover";
const onFocus = () => events === "hover and focus" || events === "focus";
const answers = () => !controlled && !disabled;

const settingsNow = (): TooltipSettings => ({
  controlled,
  disabled,
  ...eventsNow(),
  openDelays,
  closeDelays,
  closeOnEscape: escapeCloses,
  closeOnClickOutside: outsideCloses,
});

const become = (next: TooltipState) => {
  opened = next.opened;
  waits = next.waits === undefined ? "nothing" : next.waits;
  dismissed = next.dismissed;
};

type Held = { opened: boolean; waits: Wait; dismissed: boolean };

const stateNow = (): Held => ({ opened, waits, dismissed });

const ask = (asked: TooltipAsk, rule: string, expected: (held: Held) => Partial<Held>) => {
  const before = stateNow();
  become(
    tooltipAfter(
      asked,
      { opened, waits: waits === "nothing" ? undefined : waits, dismissed },
      settingsNow(),
    ),
  );
  const wanted = answers() ? { ...before, ...expected(before) } : before;
  if (opened !== wanted.opened || waits !== wanted.waits || dismissed !== wanted.dismissed) {
    throw new Error(answers() ? rule : "aControlledOrDisabledTooltipAnswersNothing");
  }
};

const shown = { opened: true, waits: "nothing" } as const;
const hidden = { opened: false, waits: "nothing" } as const;

const openedByThePointer = (held: Held): Partial<Held> =>
  !held.opened && openDelays ? { waits: "open" } : shown;

export const pointerEnters = () => {
  if (over) return;
  over = true;
  ask("pointer-enters", "thePointerOpensItAfterItsDelay", (held) => ({
    ...(onHover() ? openedByThePointer(held) : {}),
    dismissed: false,
  }));
};

export const pointerMoves = () => {
  if (!over) return;
  ask("pointer-moves", "aMoveShowsItUnlessEscapeHidIt", (held) =>
    onHover() && !held.dismissed ? openedByThePointer(held) : {},
  );
};

export const pointerLeaves = () => {
  if (!over) return;
  over = false;
  ask("pointer-leaves", "itGoesAfterThePointer", (held) => {
    if (!onHover()) return { dismissed: false };
    if (held.opened && closeDelays) return { waits: "close", dismissed: false };
    return { ...hidden, dismissed: false };
  });
};

export const focusArrives = () => {
  if (focused) return;
  focused = true;
  ask("focus-arrives", "focusShowsItAtOnce", (held) => (onFocus() && !held.dismissed ? shown : {}));
};

export const focusLeaves = () => {
  if (!focused) return;
  focused = false;
  ask("focus-leaves", "itGoesWithTheFocus", (held) => ({
    ...(onFocus() && held.opened ? hidden : {}),
    dismissed: false,
  }));
};

export const pressTarget = () =>
  ask("press", "aPressTogglesAClickTooltipAlone", (held) => {
    if (events !== "click") return {};
    return held.opened ? hidden : shown;
  });

export const pressOutside = () => {
  if (over) return;
  ask("outside-press", "aPressOutsideHidesItExactlyWhileOn", (held) =>
    held.opened && outsideCloses ? hidden : {},
  );
};

export const escape = () =>
  ask("escape", "escapeHidesItWithoutAMove", (held) =>
    held.opened && escapeCloses ? { ...hidden, dismissed: true } : {},
  );

export const delayEnds = () => {
  if (waits === "nothing") return;
  ask("delay-ends", "aDelayEndsInWhatItWaitedFor", (held) =>
    held.waits === "open" ? shown : hidden,
  );
};
TLA.fair(delayEnds);

export const agentOpens = () => ask("agent-open", "anAgentShowsIt", () => shown);

export const agentCloses = () => ask("agent-close", "anAgentHidesIt", () => hidden);

export const targetGoes = () => {
  over = false;
  focused = false;
  ask("target-goes", "aTooltipGoesWithItsTarget", () => ({ ...hidden, dismissed: false }));
};

export const appDisables = () => {
  if (disabled) return;
  const kept = opened;
  disabled = true;
  become(restingTooltip);
  if (controlled) opened = kept;
  if (waits !== "nothing" || dismissed || opened !== (controlled && kept)) {
    throw new Error("aDisabledTooltipRests");
  }
};

export const appEnables = () => {
  if (!disabled) return;
  disabled = false;
};

export const appChanges = () => {
  if (!controlled) return;
  opened = !opened;
};

export const onlyAChangeIsWaitedFor = () =>
  (waits !== "open" || (!opened && openDelays && over)) &&
  (waits !== "close" || (opened && closeDelays && !over));

export const onlyALiveTooltipWaits = () => waits === "nothing" || answers();

export const aDisabledTooltipHoldsNothingOfItsOwn = () => !disabled || controlled || !opened;

const nothingWaits = () => waits === "nothing";

export const whatWaitsEnds = TLA.leadsTo(() => !nothingWaits(), nothingWaits);
