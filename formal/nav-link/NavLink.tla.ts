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

type Press = { prevented: boolean; repeated: boolean };
type Outcome = ReturnType<typeof navLinkOutcome>;

const checkClick = ({ hears, prevents, toggles }: Outcome, { prevented }: Press) => {
  if (hears === disabled) throw new Error("onlyAClickOnADisabledLinkIsNotHeard");
  if (disabled && !prevented && !prevents) throw new Error("aDisabledLinkIsNeverFollowed");
  if (!disabled && !prevented && !toggles) throw new Error("everyOtherPressTurnsTheLink");
};

const checkSpaceOfALink = ({ prevents, toggles }: Outcome, { prevented, repeated }: Press) => {
  if (prevented) return;
  if (!prevents) throw new Error("aSpaceThatALinkTakesNeverScrolls");
  if (!repeated && !toggles) throw new Error("everyOtherPressTurnsTheLink");
};

const checkSpace = (outcome: Outcome, given: Press) => {
  if (!outcome.hears) throw new Error("onlyAClickOnADisabledLinkIsNotHeard");
  const changesNothing = !outcome.toggles && (given.prevented || !outcome.prevents);
  if (button && !changesNothing) throw new Error("aButtonLeavesSpaceToItsClick");
  if (disabled && outcome.prevents) throw new Error("aDisabledLinkLeavesSpaceToThePage");
  if (!button && !disabled) checkSpaceOfALink(outcome, given);
};

const checkWhatTurns = (given: Press) => {
  if (disabled) throw new Error("aDisabledLinkIgnoresEveryPress");
  if (given.prevented) throw new Error("aPreventedPressMovesNothing");
  if (given.repeated) throw new Error("aHeldSpaceTurnsNothing");
};

const turnOnce = () => {
  const was = latest();
  const openedBefore = opened;
  turn();
  if (owned && opened !== openedBefore) throw new Error("anOwnedLinkMovesOnlyWithItsApp");
  if (latest() === was) throw new Error("eachPressTurnsTheLatestState");
};

const press = (kind: NavLinkPress, prevented: boolean, repeated: boolean) => {
  const given = { prevented, repeated };
  const outcome = navLinkOutcome(kind, { nested: true, button, disabled, prevented, repeated });
  if (outcome.toggles) checkWhatTurns(given);
  if (kind === "click") checkClick(outcome, given);
  else checkSpace(outcome, given);
  const heardBy = kind === "click" ? "onClick" : "onKeyDown";
  heard = outcome.hears ? heardBy : "nothing";
  stopped = prevented || outcome.prevents;
  if (outcome.toggles) turnOnce();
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
