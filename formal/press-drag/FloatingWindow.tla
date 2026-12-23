---- MODULE FloatingWindow ----
EXTENDS Integers

Viewport == 5
Offset == 1
Sizes == {1, 3}
Calls == {"none", "onDragStart", "onPositionChange", "onDragEnd"}

VARIABLES constrained, axis, size, x, y, dragging, called
vars == <<constrained, axis, size, x, y, dragging, called>>

Max(a, b) == IF a > b THEN a ELSE b
Min(a, b) == IF a < b THEN a ELSE b
KeptIf(bound, value, extent) ==
  IF bound THEN Min(Max(Offset, value), Viewport - extent - Offset) ELSE value

Kept(value, extent) == KeptIf(constrained, value, extent)

Init ==
  /\ constrained \in BOOLEAN
  /\ axis \in {"free", "x"}
  /\ size = 1
  /\ x = 2
  /\ y = 2
  /\ dragging = FALSE
  /\ called = "none"

press ==
  /\ dragging' = TRUE
  /\ called' = "onDragStart"
  /\ UNCHANGED <<constrained, axis, size, x, y>>

Ignored ==
  /\ called' = "none"
  /\ UNCHANGED <<constrained, axis, size, x, y, dragging>>

pressDisabled == ~dragging /\ Ignored
pressExcluded == ~dragging /\ Ignored
pressOtherButton == ~dragging /\ Ignored

Move(left, top) ==
  IF ~dragging THEN Ignored
  ELSE
    /\ x' = Kept(left, size)
    /\ y' = IF axis = "x" THEN y ELSE Kept(top, size)
    /\ called' = "onPositionChange"
    /\ UNCHANGED <<constrained, axis, size, dragging>>

release ==
  IF ~dragging THEN Ignored
  ELSE
    /\ dragging' = FALSE
    /\ called' = "onDragEnd"
    /\ UNCHANGED <<constrained, axis, size, x, y>>

Ask(left, top) ==
  /\ x' = Kept(left, size)
  /\ y' = Kept(top, size)
  /\ called' = "onPositionChange"
  /\ UNCHANGED <<constrained, axis, size, dragging>>

askLeft == Ask(0, y) /\ TRUE
askRight == Ask(Viewport - size, y) /\ TRUE
askBottom == Ask(x, Viewport - size) /\ TRUE

resize ==
  /\ size' = IF size = 1 THEN 3 ELSE 1
  /\ x' = Kept(x, size')
  /\ y' = Kept(y, size')
  /\ called' = "none"
  /\ UNCHANGED <<constrained, axis, dragging>>

constrain ==
  /\ constrained' = ~constrained
  /\ x' = KeptIf(constrained', x, size)
  /\ y' = KeptIf(constrained', y, size)
  /\ called' = "none"
  /\ UNCHANGED <<axis, size, dragging>>

move_0_0 == Move(0, 0) /\ TRUE
move_0_4 == Move(0, 4) /\ TRUE
move_2_0 == Move(2, 0) /\ TRUE
move_2_4 == Move(2, 4) /\ TRUE
move_4_0 == Move(4, 0) /\ TRUE
move_4_4 == Move(4, 4) /\ TRUE

Moved == move_0_0 \/ move_0_4 \/ move_2_0 \/ move_2_4 \/ move_4_0 \/ move_4_4

Next ==
  \/ press \/ pressDisabled \/ pressExcluded \/ pressOtherButton
  \/ move_0_0 \/ move_0_4 \/ move_2_0 \/ move_2_4 \/ move_4_0 \/ move_4_4
  \/ release \/ askLeft \/ askRight \/ askBottom \/ resize \/ constrain

Spec == Init /\ [][Next]_vars

everyStateIsKnown ==
  /\ x \in 0..Viewport
  /\ y \in 0..Viewport
  /\ called \in Calls

aConstrainedWindowStaysInTheViewport ==
  constrained =>
    /\ x \in Offset..(Viewport - size - Offset)
    /\ y \in Offset..(Viewport - size - Offset)

everyMoveOfItIsToldButOneThatKeepsItInside ==
  [][(x' # x \/ y' # y) => (called' = "onPositionChange" \/ size' # size \/ constrained')]_vars

aPointerMovesItOnlyInADrag == [][(~dragging /\ Moved) => (x' = x /\ y' = y)]_vars

anXDragKeepsItsHeight == [][(axis = "x" /\ Moved) => y' = y]_vars

aDragEndsOnce == [][(called' = "onDragEnd") = (dragging /\ ~dragging')]_vars
====
