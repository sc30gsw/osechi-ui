import { TLA } from "tla";
import { answerTo, isShown, type PopoverAsk } from "#/packages/core/src/popover-states.ts";

let opened!: boolean;
let asked: "nothing" | "open" | "close" = "nothing";
let controlled!: boolean;
let disabled!: boolean;
let escapeCloses!: boolean;
let outsideCloses!: boolean;
let dismissed = false;
let focusReturned = false;
let groupMovedOn = false;

const isShownNow = () => isShown(opened, disabled);

const nothingSaid = () => {
  asked = "nothing";
  dismissed = false;
  focusReturned = false;
};

const groupHearsWhetherItIsShown = () => {
  if (!isShownNow()) groupMovedOn = false;
};

const answer = (ask: PopoverAsk) => {
  const wasOpened = opened;
  const answered = answerTo(ask, opened, {
    controlled,
    disabled,
    closeOnEscape: escapeCloses,
    closeOnClickOutside: outsideCloses,
  });
  nothingSaid();
  dismissed = answered.dismisses;
  focusReturned = answered.returnsFocus;
  if (answered.asksFor !== undefined) {
    if (controlled) asked = answered.asksFor ? "open" : "close";
    else opened = answered.asksFor;
  }
  groupHearsWhetherItIsShown();
  if (typeof dismissed !== "boolean" || typeof focusReturned !== "boolean") {
    throw new Error("eachAnswerIsKnown");
  }
  if (disabled && (opened !== wasOpened || asked !== "nothing" || dismissed)) {
    throw new Error("aDisabledPopoverAnswersNothing");
  }
};

const isAskedToBe = (wanted: boolean, wasOpened: boolean) =>
  controlled
    ? opened === wasOpened && asked === (wanted ? "open" : "close")
    : opened === wanted && asked === "nothing";

const isLeft = (wasOpened: boolean) => opened === wasOpened && asked === "nothing" && !dismissed;

export const pressTarget = () => {
  const wasOpened = opened;
  answer("target-press");
  if (opened !== (disabled || controlled ? wasOpened : !wasOpened) || asked !== "nothing") {
    throw new Error("aPressOnTheTargetTogglesOrDoesNothing");
  }
  if (dismissed) throw new Error("onlyALeaveDismisses");
};

export const pressOutside = () => {
  const wasOpened = opened;
  const dismisses = isShownNow() && outsideCloses;
  answer("outside-press");
  if (dismissed !== dismisses || focusReturned || (!dismisses && !isLeft(wasOpened))) {
    throw new Error("aPressOutsideDismissesExactlyWhileOn");
  }
};

const leaveByKey = (ask: "escape-inside" | "back") => {
  if (!isShownNow()) return;
  const wasOpened = opened;
  answer(ask);
  if (
    dismissed !== escapeCloses ||
    focusReturned !== escapeCloses ||
    (!escapeCloses && !isLeft(wasOpened))
  ) {
    throw new Error("escapeInsideAndBackDismissExactlyWhileOn");
  }
};

export const escapeInside = () => leaveByKey("escape-inside");

export const escapeElsewhere = () => {
  if (!isShownNow()) return;
  answer("escape-elsewhere");
  if (!isShownNow() || asked !== "nothing" || dismissed) {
    throw new Error("escapeElsewhereLeavesItOpen");
  }
};

export const back = () => leaveByKey("back");

export const pressContextMenu = () => {
  const wasOpened = opened;
  answer("context-press");
  const opens = !disabled && !wasOpened;
  if (dismissed || !(opens ? isAskedToBe(true, wasOpened) : isLeft(wasOpened))) {
    throw new Error("aContextMenuPressNeverCloses");
  }
};

const answerAgent = (ask: "agent-open" | "agent-close", wanted: boolean) => {
  const wasOpened = opened;
  answer(ask);
  const moves = !disabled && wasOpened !== wanted;
  if (dismissed || !(moves ? isAskedToBe(wanted, wasOpened) : isLeft(wasOpened))) {
    throw new Error("anAgentOpensAndClosesIt");
  }
};

export const agentOpens = () => answerAgent("agent-open", true);

export const agentCloses = () => answerAgent("agent-close", false);

export const groupMovesOn = () => {
  if (!isShownNow() || groupMovedOn) return;
  const wasOpened = opened;
  groupMovedOn = true;
  answer("group-close");
  if (dismissed || focusReturned || !isAskedToBe(false, wasOpened)) {
    throw new Error("theGroupAsksToCloseAndDismissesNothing");
  }
};

export const appGrants = () => {
  if (asked === "nothing") return;
  opened = asked === "open";
  nothingSaid();
  groupHearsWhetherItIsShown();
};

export const appChanges = () => {
  if (!controlled) return;
  opened = !opened;
  nothingSaid();
  groupHearsWhetherItIsShown();
};

export const appDisables = () => {
  disabled = !disabled;
  nothingSaid();
  groupHearsWhetherItIsShown();
};

export const onlyAControlledPopoverAsks = () => asked === "nothing" || controlled;

export const focusReturnsOnlyAtADismissal = () => !focusReturned || dismissed;

export const aDismissalAsksToClose = () => !dismissed || (controlled ? asked === "close" : !opened);

export const onlyAnAppKeepsItOpenBesideAnotherOfItsGroup = () =>
  !groupMovedOn || (controlled && isShownNow());

type Before = { opened: boolean; disabled: boolean };

export const aClosedPopoverIsNeverDismissed = TLA.always(
  (before: Before) => !dismissed || (before.opened && !before.disabled),
);
