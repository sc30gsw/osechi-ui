import { UndoButton, type UndoButtonProps } from "@osechi/animated";
import { createSignal } from "solid-js";

export function Demo(props: UndoButtonProps) {
  const [place, setPlace] = createSignal("in the inbox");
  return (
    <>
      <UndoButton
        {...props}
        onAct={() => setPlace("about to be archived")}
        onUndo={() => setPlace("in the inbox")}
        onSettle={() => setPlace("in the archive")}
      >
        Archive
      </UndoButton>
      <p>The letter is {place()}.</p>
    </>
  );
}
