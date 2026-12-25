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
  const changed = (change: Partial<DropzoneStates<Read>>): DropzoneStates<Read> => ({
    ...states,
    ...change,
  });
  const noDrag = { shown: "idle", dragRead: undefined } as const;
  switch (signal.type) {
    case "dragEntered":
      return states.dialogOpen ? states : changed({ dragRead: signal.read });
    case "dragJudged":
      return states.dragRead === signal.read
        ? changed({ shown: signal.shown, dragRead: undefined })
        : states;
    case "dragLeft":
      return changed(noDrag);
    case "dropped":
      return states.dialogOpen
        ? states
        : changed({ ...noDrag, dropRead: signal.read ?? states.dropRead });
    case "pasted":
      return changed({ dropRead: signal.read });
    case "dialogOpened":
      return changed({ ...noDrag, dialogOpen: true });
    case "dialogCancelled":
      return changed({ dialogOpen: false });
    case "picked":
      return changed({ dialogOpen: false, dropRead: signal.read ?? states.dropRead });
    case "readEnded":
      return changed({
        dragRead: states.dragRead === signal.read ? undefined : states.dragRead,
        dropRead: states.dropRead === signal.read ? undefined : states.dropRead,
      });
  }
}

export function shownWhile<Read>(states: DropzoneStates<Read>, takesDrags: boolean): DragShown {
  return takesDrags ? states.shown : "idle";
}
