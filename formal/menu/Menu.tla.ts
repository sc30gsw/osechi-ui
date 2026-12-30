import { TLA } from "tla";
import { askedAfter, type HoverRequest } from "#/packages/core/src/delayed-hover-states.ts";
import {
  menuAfterDelay,
  type MenuAnswer,
  menuAnswer,
  type MenuAsk,
  type MenuTrigger,
} from "#/packages/core/src/menu-states.ts";

type Maybe = HoverRequest | "none";

let trigger!: MenuTrigger;
let delayed!: boolean;
let appAgrees!: boolean;
let disabled = false;
let opened = false;
let pinned = false;
let waiting: Maybe = "none";
let told: Maybe = "none";
let asked: MenuAsk | "none" = "none";

const turn = (request: HoverRequest) => {
  waiting = "none";
  if (opened === (request === "open")) return;
  told = request;
  if (appAgrees) opened = request === "open";
};

const follow = (answer: MenuAnswer) => {
  pinned = answer.pinned;
  if (answer.does === "nothing") return;
  if (answer.does === "open" || answer.does === "close") {
    turn(answer.does);
    return;
  }
  const request: HoverRequest = answer.does === "open-later" ? "open" : "close";
  const { runs, waits } = askedAfter(request, delayed ? 100 : 0);
  waiting = waits ?? "none";
  if (runs === undefined) return;
  const after = menuAfterDelay(runs, { opened, pinned }, { trigger, disabled });
  pinned = after.pinned;
  if (after.does !== "nothing") turn(runs);
};

const ask = (what: MenuAsk) => {
  told = "none";
  asked = what;
  follow(menuAnswer(what, { opened, pinned }, { trigger, disabled }));
};

export const pressTarget = () => ask("target-press");

export const enterTarget = () => ask("target-enter");

export const leaveTarget = () => ask("target-leave");

export const enterDropdown = () => {
  if (opened && !disabled) ask("dropdown-enter");
};

export const leaveDropdown = () => {
  if (opened && !disabled) ask("dropdown-leave");
};

export const pressItem = () => {
  if (opened && !disabled) ask("item-press");
};

export const dismiss = () => {
  if (opened && !disabled) ask("dismissal");
};

export const agentOpens = () => {
  if (!opened && !disabled) ask("agent-open");
};

export const delayEnds = () => {
  if (waiting === "none") return;
  const ended = waiting;
  waiting = "none";
  told = "none";
  asked = "none";
  follow(menuAfterDelay(ended, { opened, pinned }, { trigger, disabled }));
};
TLA.fair(delayEnds);

export const switchDisabled = () => {
  disabled = !disabled;
  told = "none";
  asked = "none";
};

export const appSwitches = () => {
  if (appAgrees) return;
  opened = !opened;
  told = "none";
  asked = "none";
};

export const aClickMenuNeverWaits = () => trigger !== "click" || (waiting === "none" && !pinned);

export const onlyAPressPins = () => trigger === "click-hover" || !pinned;

export const aPinnedMenuIsOpenOrOpens = () => !pinned || !appAgrees || opened || waiting !== "none";

export const aPressOnAnItemOrADismissalClosesForGood = () =>
  (asked !== "item-press" && asked !== "dismissal") ||
  (waiting === "none" && !pinned && (!appAgrees || !opened) && told === "close");

export const anAgentOpensAtOnce = () =>
  asked !== "agent-open" || (waiting === "none" && told === "open");

type Before = {
  opened: boolean;
  pinned: boolean;
  waiting: Maybe;
  disabled: boolean;
};

export const aDisabledMenuTellsNothing = TLA.always(
  (before: Before) => !before.disabled || !disabled || told === "none",
);

export const aDisabledMenuKeepsWhatItAskedFor = TLA.always(
  (before: Before) =>
    asked === "none" ||
    !before.disabled ||
    (before.waiting === waiting && before.opened === opened && before.pinned === pinned),
);

export const itTellsOnlyAChange = TLA.always(
  (before: Before) => told === "none" || before.opened === (told === "close"),
);

export const aPressSwitchesAClickMenu = TLA.always(
  (before: Before) =>
    asked !== "target-press" ||
    trigger !== "click" ||
    disabled ||
    told === (before.opened ? "close" : "open"),
);

export const aPressPinsAMenuThatHovers = TLA.always(
  (before: Before) =>
    asked !== "target-press" ||
    trigger !== "click-hover" ||
    disabled ||
    (pinned &&
      (before.opened
        ? told === "none" && waiting === before.waiting
        : delayed
          ? told === "none" && waiting === "open"
          : told === "open")),
);

export const aPressDoesNothingToAHoverMenu = TLA.always(
  (before: Before) =>
    asked !== "target-press" ||
    trigger !== "hover" ||
    (told === "none" && before.waiting === waiting),
);

export const thePointerThatComesKeepsItOpen = TLA.always(
  (before: Before) =>
    (asked !== "target-enter" && asked !== "dropdown-enter") ||
    trigger === "click" ||
    disabled ||
    (waiting !== "close" &&
      (delayed ? waiting === "open" : before.opened || told === "open") &&
      pinned === (before.opened && before.pinned)),
);

export const aPinnedMenuStaysWhenThePointerLeavesItsTarget = TLA.always(
  (before: Before) =>
    asked !== "target-leave" ||
    !before.pinned ||
    (told === "none" && before.waiting === waiting && pinned),
);

export const thePointerThatLeavesCloses = TLA.always(
  (before: Before) =>
    (asked !== "target-leave" && asked !== "dropdown-leave") ||
    trigger === "click" ||
    disabled ||
    (asked === "target-leave" && before.pinned) ||
    (delayed ? waiting === "close" : !before.opened || told === "close"),
);

export const anEndedDelayDoesWhatWaited = TLA.always(
  (before: Before) =>
    before.waiting === "none" ||
    waiting !== "none" ||
    asked !== "none" ||
    disabled !== before.disabled ||
    before.opened !== opened ||
    disabled ||
    told === (before.opened === (before.waiting === "open") ? "none" : before.waiting),
);

const nothingWaits = () => waiting === "none";

export const whatWaitsEnds = TLA.leadsTo(() => !nothingWaits(), nothingWaits);
