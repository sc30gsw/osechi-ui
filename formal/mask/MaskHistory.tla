---- MODULE MaskHistory ----
EXTENDS Naturals, Sequences

Width == 2
Kept == 2
Chars == {1, 2}
Raws == UNION {[1..n -> Chars] : n \in 0..Width}
Calls == {"none", "change", "complete"}

VARIABLES raw, focused, undone, redone, clears, called
vars == <<raw, focused, undone, redone, clears, called>>

Init ==
  /\ raw = <<>>
  /\ focused = FALSE
  /\ undone = <<>>
  /\ redone = <<>>
  /\ clears \in BOOLEAN
  /\ called = "none"

Last(entries) == entries[Len(entries)]
Rest(entries) == SubSeq(entries, 1, Len(entries) - 1)

Tell(value) ==
  called' = IF value = raw THEN "none"
            ELSE IF Len(value) = Width /\ Len(raw) < Width THEN "complete"
            ELSE "change"

Edit(value) ==
  /\ focused
  /\ value = raw \/ Len(undone) < Kept
  /\ raw' = value
  /\ undone' = IF value = raw THEN undone ELSE Append(undone, raw)
  /\ redone' = IF value = raw THEN redone ELSE <<>>
  /\ Tell(value)
  /\ UNCHANGED <<focused, clears>>

Type(char) == Edit(IF Len(raw) = Width THEN raw ELSE Append(raw, char))

type_1 == Type(1) /\ TRUE
type_2 == Type(2) /\ TRUE

backspace == Edit(IF raw = <<>> THEN raw ELSE Rest(raw)) /\ TRUE

undo ==
  /\ focused
  /\ undone # <<>>
  /\ raw' = Last(undone)
  /\ undone' = Rest(undone)
  /\ redone' = Append(redone, raw)
  /\ Tell(Last(undone))
  /\ UNCHANGED <<focused, clears>>

redo ==
  /\ focused
  /\ redone # <<>>
  /\ raw' = Last(redone)
  /\ redone' = Rest(redone)
  /\ undone' = Append(undone, raw)
  /\ Tell(Last(redone))
  /\ UNCHANGED <<focused, clears>>

focus ==
  /\ ~focused
  /\ focused' = TRUE
  /\ called' = "none"
  /\ UNCHANGED <<raw, undone, redone, clears>>

LeftWith == IF clears /\ Len(raw) < Width THEN <<>> ELSE raw

blur ==
  /\ focused
  /\ focused' = FALSE
  /\ raw' = LeftWith
  /\ Tell(LeftWith)
  /\ UNCHANGED <<undone, redone, clears>>

reset ==
  /\ raw' = <<>>
  /\ undone' = <<>>
  /\ redone' = <<>>
  /\ called' = "change"
  /\ UNCHANGED <<focused, clears>>

Next ==
  \/ type_1
  \/ type_2
  \/ backspace
  \/ undo
  \/ redo
  \/ focus
  \/ blur
  \/ reset

Spec == Init /\ [][Next]_vars

everyStateIsKnown ==
  /\ raw \in Raws
  /\ focused \in BOOLEAN
  /\ called \in Calls
  /\ Len(undone) + Len(redone) <= Kept

anUnfinishedValueNeverOutlivesTheFocus == (clears /\ ~focused) => Len(raw) \in {0, Width}

aCallTellsAChange ==
  [][(called' # "none") = (raw' # raw \/ (undone' = <<>> /\ redone' = <<>> /\ reset))]_vars

onCompleteRunsOnlyWhenTheLastSlotFills ==
  [][(called' = "complete") = (Len(raw) < Width /\ Len(raw') = Width)]_vars

aNewEditForgetsWhatWasUndone ==
  [][(raw' # raw /\ (type_1 \/ type_2 \/ backspace))
     => (redone' = <<>> /\ Last(undone') = raw)]_vars

undoAndRedoAreInverse ==
  [][/\ undo => Last(redone') = raw
     /\ redo => Last(undone') = raw]_vars
====
