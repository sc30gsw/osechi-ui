import { navLinkOutcome } from "#/packages/core/src/nav-link-states.ts";
import type { NavLinkPress } from "#/packages/core/src/nav-link-states.ts";

type Request = "none" | "open" | "closed";
type Handler = "nothing" | "onClick" | "onKeyDown";

let owned!: boolean;
let button!: boolean;
let disabled!: boolean;
let opened!: boolean;
let asked: Request = "none";
let heard: Handler = "nothing";
let stopped = false;

const latest = () => (asked === "none" ? opened : asked === "open");

const turn = () => {
  if (owned) asked = latest() ? "closed" : "open";
  else opened = !opened;
};

const press = (kind: NavLinkPress, prevented: boolean, repeated: boolean) => {
  const isClick = kind === "click";
  const pressed = { nested: true, button, disabled, prevented, repeated };
  const { hears, prevents, toggles } = navLinkOutcome(kind, pressed);
  const stops = prevented || prevents;
  if (disabled && toggles) throw new Error("aDisabledLinkIgnoresEveryPress");
  if (hears !== !(isClick && disabled)) throw new Error("onlyAClickOnADisabledLinkIsNotHeard");
  if (prevented && toggles) throw new Error("aPreventedPressMovesNothing");
  if (repeated && toggles) throw new Error("aHeldSpaceTurnsNothing");
  if (isClick && disabled && !stops) throw new Error("aDisabledLinkIsNeverFollowed");
  if (!isClick && button && (toggles || (prevents && !prevented))) {
    throw new Error("aButtonLeavesSpaceToItsClick");
  }
  if (!isClick && !button && !disabled && !stops) {
    throw new Error("aSpaceThatALinkTakesNeverScrolls");
  }
  if (!isClick && disabled && prevents) throw new Error("aDisabledLinkLeavesSpaceToThePage");
  if (!disabled && !prevented && !repeated && (isClick || !button) && !toggles) {
    throw new Error("everyOtherPressTurnsTheLink");
  }
  heard = !hears ? "nothing" : isClick ? "onClick" : "onKeyDown";
  stopped = stops;
  if (!toggles) return;
  const was = latest();
  turn();
  if (latest() === was) throw new Error("eachPressTurnsTheLatestState");
};

export const click = () => press("click", false, false);

export const preventedClick = () => {
  if (disabled) return;
  press("click", true, false);
};

export const space = () => press("space", false, false);

export const heldSpace = () => press("space", false, true);

export const preventedSpace = () => press("space", true, false);

export const take = () => {
  if (asked === "none") return;
  opened = asked === "open";
  asked = "none";
};

export const refuse = () => {
  if (asked === "none") return;
  asked = "none";
};

export const write = () => {
  if (!owned || asked !== "none") return;
  opened = !opened;
};

export const switchDisabled = () => {
  if (asked !== "none") return;
  disabled = !disabled;
};

export const onlyAnAppThatOwnsItIsAsked = () => asked === "none" || owned;

export const aClickThatIsHeardIsNeverFollowed = () => heard !== "onClick" || stopped;

/** @always */
export const anOwnedLinkMovesOnlyWithItsApp = (before: { opened: boolean }) =>
  !owned || opened === before.opened || asked === "none";
