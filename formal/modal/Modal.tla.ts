import { TLA } from "tla";
import {
  callsOnClose,
  type ModalCloseReason,
  mountsContent,
} from "#/packages/core/src/modal-states.ts";

let opened = false;
let dialog: "closed" | "open" | "closing" = "closed";
let escapeCloses = true;
let outsideCloses = true;
let keepMounted = true;
let typed = false;

const askToClose = (reason: ModalCloseReason) => {
  const closes = callsOnClose(reason, escapeCloses);
  opened = !closes;
  dialog = closes ? "closing" : "open";
};

export const open = () => {
  if (dialog !== "closed") return;
  opened = true;
  dialog = "open";
};

export const escape = () => {
  if (dialog !== "open") return;
  askToClose("escape-key");
  if (opened === escapeCloses) throw new Error("escapeClosesExactlyWhileOn");
};

export const pressOutside = () => {
  if (dialog !== "open") return;
  if (outsideCloses) askToClose("outside-press");
  else opened = true;
  if (opened === outsideCloses) throw new Error("aPressOutsideClosesExactlyWhileOn");
};

export const closeButton = () => {
  if (dialog !== "open") return;
  askToClose("close-press");
  if (opened) throw new Error("theCloseButtonCloses");
};

export const pressInside = () => {
  if (dialog !== "open") return;
  opened = true;
};

export const dragOut = () => {
  if (dialog !== "open") return;
  opened = true;
};

export const typeText = () => {
  if (dialog !== "open") return;
  typed = mountsContent(keepMounted, true);
  if (typed !== true) throw new Error("anOpenModalHoldsWhatIsTyped");
};

export const exitEnds = () => {
  if (dialog !== "closing") return;
  dialog = "closed";
  typed = typed && mountsContent(keepMounted, false);
};
TLA.fair(exitEnds);

export const toggleEscape = () => {
  if (dialog !== "closed") return;
  escapeCloses = !escapeCloses;
};

export const toggleOutside = () => {
  if (dialog !== "closed") return;
  outsideCloses = !outsideCloses;
};

export const toggleKeep = () => {
  if (dialog !== "closed") return;
  keepMounted = !keepMounted;
  typed = typed && mountsContent(keepMounted, false);
};

export const theDialogIsOpenExactlyWhileTheAppSaysSo = () => (dialog === "open") === opened;

export const aClosedModalHoldsTextOnlyWhenKept = () =>
  dialog !== "closed" || typed === false || (typed === true && keepMounted);

type Before = { dialog: "closed" | "open" | "closing"; typed: boolean };

export const theTextGoesOnlyWithTheContent = TLA.always(
  (before: Before) => !before.typed || typed || (dialog === "closed" && !keepMounted),
);

export const theTextComesOnlyFromTyping = TLA.always(
  (before: Before) => before.typed || !typed || (before.dialog === "open" && dialog === "open"),
);

const theDialogHasLeft = () => dialog === "closed";

export const aClosingDialogLeaves = TLA.leadsTo(
  () => dialog === "closing" && !theDialogHasLeft(),
  theDialogHasLeft,
);
