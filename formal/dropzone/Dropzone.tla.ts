import { TLA } from "tla";
import {
  type DragShown,
  type DropzoneSignal,
  type DropzoneStates,
  shownWhile,
  statesAfter,
} from "#/packages/dropzone/src/internal-dropzone-states.ts";

type Read = 1 | 2;
type Held = 0 | Read;
type Going = "none" | "drag" | "drop";

let shown: DragShown = "idle";
let seen: DragShown = "idle";
let dialog = false;
let dragRead: Held = 0;
let dropRead: Held = 0;
let going: [Going, Going] = ["none", "none"];
let over = false;
let disabled = false;
let called: Held = 0;

const readOf = (held: Held): Read | undefined => (held === 0 ? undefined : held);

const goingAt = (read: Read) => (read === 1 ? going[0] : going[1]);

const goes = (read: Read, kind: Going) => {
  going = read === 1 ? [kind, going[1]] : [going[0], kind];
};

type Kept = { shown: DragShown; dialog: boolean; dragRead: Held; dropRead: Held };

const keptNow = (): Kept => ({ shown, dialog, dragRead, dropRead });

const see = () => {
  called = 0;
  seen = shownWhile(
    { shown, dialogOpen: dialog, dragRead: readOf(dragRead), dropRead: readOf(dropRead) },
    !disabled,
  );
};

const hear = (signal: DropzoneSignal<Read>, rule: string, expected: Partial<Kept>) => {
  const wanted = { ...keptNow(), ...expected };
  const states: DropzoneStates<Read> = {
    shown,
    dialogOpen: dialog,
    dragRead: readOf(dragRead),
    dropRead: readOf(dropRead),
  };
  const next = statesAfter(states, signal);
  shown = next.shown;
  dialog = next.dialogOpen;
  dragRead = next.dragRead ?? 0;
  dropRead = next.dropRead ?? 0;
  if (
    shown !== wanted.shown ||
    dialog !== wanted.dialog ||
    dragRead !== wanted.dragRead ||
    dropRead !== wanted.dropRead
  ) {
    throw new Error(rule);
  }
  see();
};

const noDrag = { shown: "idle", dragRead: 0 } as const;

export const enter = (read: Read) => {
  if (disabled || dialog || goingAt(read) !== "none") return;
  goes(read, "drag");
  over = true;
  hear({ type: "dragEntered", read }, "aDragIsReadAsItComesOver", { dragRead: read });
};

export const enterIgnored = () => {
  if (!disabled && !dialog) return;
  over = true;
  if (dialog) hear({ type: "dragEntered", read: 1 }, "aDragUnderAnOpenDialogStartsNoRead", {});
  else see();
};

export const leave = () => {
  if (!over) return;
  over = false;
  hear({ type: "dragLeft" }, "aDragThatLeavesShowsNothing", noDrag);
};

export const drop = (read: Read) => {
  if (!over || disabled || dialog || goingAt(read) !== "none") return;
  goes(read, "drop");
  over = false;
  hear({ type: "dropped", read }, "aDropEndsTheDragAndIsRead", { ...noDrag, dropRead: read });
};

export const dropIgnored = () => {
  if (!over || (!disabled && !dialog)) return;
  over = false;
  hear(
    { type: "dropped", read: disabled ? undefined : 1 },
    "aDropThatIsIgnoredEndsTheDragAndStartsNoRead",
    noDrag,
  );
};

export const paste = (read: Read) => {
  if (disabled || goingAt(read) !== "none") return;
  goes(read, "drop");
  hear({ type: "pasted", read }, "aPasteIsRead", { dropRead: read });
};

export const openDialog = () => {
  if (disabled) return;
  hear({ type: "dialogOpened" }, "anOpenDialogEndsTheDrag", { ...noDrag, dialog: true });
};

export const cancelDialog = () => {
  if (!dialog) return;
  hear({ type: "dialogCancelled" }, "aCancelOnlyClosesTheDialog", { dialog: false });
};

export const pick = (read: Read) => {
  if (!dialog || disabled || goingAt(read) !== "none") return;
  goes(read, "drop");
  hear({ type: "picked", read }, "aPickIsRead", { dialog: false, dropRead: read });
};

export const pickIgnored = () => {
  if (!dialog || !disabled) return;
  hear({ type: "picked", read: undefined }, "aPickWhileDisabledOnlyClosesTheDialog", {
    dialog: false,
  });
};

export const judge = (read: Read, verdict: DragShown) => {
  if (goingAt(read) !== "drag") return;
  goes(read, "none");
  hear(
    { type: "dragJudged", read, shown: verdict },
    "aReadThatIsLateChangesNoVerdict",
    dragRead === read ? { shown: verdict, dragRead: 0 } : {},
  );
};

const endRead = (read: Read) => {
  goes(read, "none");
  hear({ type: "readEnded", read }, "aReadThatEndsIsHeldNoMore", {
    ...(dragRead === read ? { dragRead: 0 } : {}),
    ...(dropRead === read ? { dropRead: 0 } : {}),
  });
};

export const arrive = (read: Read) => {
  if (goingAt(read) !== "drop") return;
  const isLatest = dropRead === read;
  endRead(read);
  called = isLatest ? read : 0;
};

export const fail = (read: Read) => {
  if (goingAt(read) === "none") return;
  endRead(read);
};

export const switchDisabled = () => {
  disabled = !disabled;
  see();
};

export const aVerdictShowsOnlyWhileADragIsOver = () => seen === "idle" || over;

export const aDisabledDropzoneShowsNothing = () => !disabled || seen === "idle";

export const nothingShowsUnderAnOpenDialog = () => !dialog || seen === "idle";

export const anEnabledDropzoneShowsItsVerdict = () => disabled || seen === shown;

export const theReadHeldIsGoing = () =>
  (dragRead === 0 || goingAt(dragRead) === "drag") &&
  (dropRead === 0 || goingAt(dropRead) === "drop");

type Before = { dropRead: Held };

export const onlyTheLatestDropReachesTheCallbacks = TLA.always(
  (before: Before) => called === 0 || called === before.dropRead,
);
