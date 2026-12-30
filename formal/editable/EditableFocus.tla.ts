import { TLA } from "tla";
import {
  type EditableActivationMode,
  type EditableSubmitMode,
  focusAfterExit,
  type PreviewPress,
  startsEdit,
  submitsOn,
  takesPresses,
} from "#/packages/core/src/editable-focus-states.ts";

type Place = "outside" | "nowhere" | "preview" | "field" | "trigger" | "final";

let activation!: EditableActivationMode;
let submitMode!: EditableSubmitMode;
let locked!: boolean;
let final!: boolean;
let editing!: boolean;
let focus!: Place;
let ended: "none" | "submit" | "cancel" = "none";

if (focus !== (editing ? "field" : "outside")) process.exit();

const previewNow = () => ({ activationMode: activation, locked });

const isInteractive = () => activation !== "none" && !locked;

const enter = () => {
  if (locked) throw new Error("aLockedPreviewStartsNoEdit");
  editing = true;
  focus = "field";
  ended = "none";
};

const moveTo = (place: Place) => {
  focus = place;
  ended = "none";
};

const exit = (how: "submit" | "cancel") => {
  const target = focusAfterExit(final, previewNow());
  const stays = focus === "field" || focus === "trigger" ? "nowhere" : focus;
  editing = false;
  if (target !== "first") focus = target;
  else focus = locked ? stays : "trigger";
  ended = how;
  if (final !== (focus === "final")) throw new Error("focusReturnsToWhereTheAppSays");
  if (!final && isInteractive() !== (focus === "preview")) {
    throw new Error("focusReturnsToAPreviewThatTakesIt");
  }
  if (!final && !isInteractive() && target !== "first") {
    throw new Error("withNoPreviewToPressFocusReturnsToTheFirstControl");
  }
};

const startsNow = (how: PreviewPress, modes: readonly EditableActivationMode[]) => {
  const starts = startsEdit(how, previewNow());
  if (starts !== (isInteractive() && modes.includes(activation))) {
    throw new Error("aPreviewStartsAnEditAsItsActivationSays");
  }
  return starts;
};

const press = (how: PreviewPress, modes: readonly EditableActivationMode[]) => {
  const starts = startsNow(how, modes);
  if (takesPresses(previewNow()) !== isInteractive()) {
    throw new Error("onlyAPreviewToPressTakesFocus");
  }
  if (starts) enter();
  else moveTo(isInteractive() ? "preview" : "nowhere");
};

export const tabToPreview = () => {
  if (editing || !takesPresses(previewNow()) || focus === "preview") return;
  press("focus", ["focus"]);
};

export const clickPreview = () => {
  if (editing) return;
  press("click", ["focus", "click"]);
};

export const dblclickPreview = () => {
  if (editing) return;
  startsNow("dblclick", ["dblclick"]);
  if (activation !== "dblclick" || locked) return;
  press("dblclick", ["dblclick"]);
};

export const keyOnPreview = () => {
  if (editing || focus !== "preview") return;
  press("key", ["focus", "click", "dblclick"]);
};

export const pressEdit = () => {
  if (editing || locked) return;
  enter();
};

export const tabToTrigger = () => {
  if (focus !== "field") return;
  moveTo("trigger");
};

export const tabToField = () => {
  if (!editing || focus === "field") return;
  moveTo("field");
};

const submitsNow = (how: "enter" | "blur") => {
  const submits = submitsOn(how, submitMode);
  if (submits !== (submitMode === "both" || submitMode === how)) {
    throw new Error("itSubmitsOnlyInItsModes");
  }
  return submits;
};

export const leave = () => {
  if (!editing || (focus !== "field" && focus !== "trigger")) return;
  moveTo("outside");
  if (!submitsNow("blur")) return;
  editing = false;
  ended = "submit";
};

export const keyEnter = () => {
  if (!editing || focus !== "field") return;
  if (submitsNow("enter")) exit("submit");
  else moveTo("field");
};

export const keyEscape = () => {
  if (!editing || focus !== "field") return;
  exit("cancel");
};

export const pressSubmit = () => {
  if (!editing) return;
  exit("submit");
};

export const pressCancel = () => {
  if (!editing) return;
  exit("cancel");
};

export const aPreviewWithTheFocusCanBePressed = () => focus !== "preview" || isInteractive();

type Before = { editing: boolean; focus: Place };

export const anEditStartsInTheField = TLA.always(
  (before: Before) => before.editing || !editing || focus === "field",
);

export const anExitStartsNoEdit = () => ended === "none" || (!editing && focus !== "field");

export const onlyLeavingEndsAnEditWithTheFocusOutside = TLA.always(
  (before: Before) =>
    !before.editing || editing || focus !== "outside" || before.focus !== "outside" || locked,
);

export const onlyAnExitEndsAnEdit = TLA.always(
  (before: Before) => !before.editing || editing || ended !== "none",
);
