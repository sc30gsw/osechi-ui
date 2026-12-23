export type DragShown = "idle" | "accept" | "reject";

export type DropzoneStates<Read> = {
  readonly shown: DragShown;
  readonly dialogOpen: boolean;
  readonly dragRead: Read | undefined;
  readonly dropRead: Read | undefined;
};

export type DropzoneSignal<Read> =
  | { readonly type: "dragEntered"; readonly read: Read }
  | { readonly type: "dragJudged"; readonly read: Read; readonly shown: DragShown }
  | { readonly type: "dragLeft" }
  | { readonly type: "dropped"; readonly read: Read | undefined }
  | { readonly type: "pasted"; readonly read: Read }
  | { readonly type: "dialogOpened" }
  | { readonly type: "dialogCancelled" }
  | { readonly type: "picked"; readonly read: Read | undefined }
  | { readonly type: "readEnded"; readonly read: Read };

export function statesAfter<Read>(
  states: DropzoneStates<Read>,
  signal: DropzoneSignal<Read>,
): DropzoneStates<Read> {
  const withoutDrag = { ...states, shown: "idle", dragRead: undefined } as const;
  switch (signal.type) {
    case "dragEntered":
      return states.dialogOpen ? states : { ...states, dragRead: signal.read };
    case "dragJudged":
      return states.dragRead === signal.read
        ? { ...states, shown: signal.shown, dragRead: undefined }
        : states;
    case "dragLeft":
      return withoutDrag;
    case "dropped":
      return states.dialogOpen
        ? states
        : { ...withoutDrag, dropRead: signal.read ?? states.dropRead };
    case "pasted":
      return { ...states, dropRead: signal.read };
    case "dialogOpened":
      return { ...withoutDrag, dialogOpen: true };
    case "dialogCancelled":
      return { ...states, dialogOpen: false };
    case "picked":
      return { ...states, dialogOpen: false, dropRead: signal.read ?? states.dropRead };
    case "readEnded":
      return {
        ...states,
        dragRead: states.dragRead === signal.read ? undefined : states.dragRead,
        dropRead: states.dropRead === signal.read ? undefined : states.dropRead,
      };
  }
}

export function shownWhile<Read>(states: DropzoneStates<Read>, takesDrags: boolean): DragShown {
  return takesDrags ? states.shown : "idle";
}
