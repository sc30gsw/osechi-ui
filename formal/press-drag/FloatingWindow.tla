---- MODULE FloatingWindow ----
EXTENDS Integers

Viewports == {5, 7}
Offset == 1
Sizes == {1, 3}
Calls == {"none", "onDragStart", "onPositionChange", "onDragEnd"}

VARIABLES constrained, axis, viewport, size, x, y, dragging, called
vars == <<constrained, axis, viewport, size, x, y, dragging, called>>

Max(a, b) == IF a > b THEN a ELSE b
Min(a, b) == IF a < b THEN a ELSE b
KeptIf(bound, value, extent) ==
  IF bound THEN Min(Max(Offset, value), viewport - extent - Offset) ELSE value

Kept(value, extent) == KeptIf(constrained, value, extent)

Init ==
  /\ constrained \in BOOLEAN
  /\ axis \in {"free", "x"}
  /\ viewport = 5
  /\ size = 1
  /\ x = 2
  /\ y = 2
  /\ dragging = FALSE
  /\ called = "none"

Ignored ==
  /\ called' = "none"
  /\ UNCHANGED <<constrained, axis, viewport, size, x, y, dragging>>

press ==
  IF dragging THEN Ignored
  ELSE
    /\ dragging' = TRUE
    /\ called' = "onDragStart"
    /\ UNCHANGED <<constrained, axis, viewport, size, x, y>>

pressDisabled == ~dragging /\ Ignored
pressExcluded == ~dragging /\ Ignored
pressOtherButton == ~dragging /\ Ignored

Move(left, top) ==
  IF ~dragging THEN Ignored
  ELSE
    /\ x' = Kept(left, size)
    /\ y' = IF axis = "x" THEN Kept(y, size) ELSE Kept(top, size)
    /\ called' = "onPositionChange"
    /\ UNCHANGED <<constrained, axis, viewport, size, dragging>>

End ==
  IF ~dragging THEN Ignored
  ELSE
    /\ dragging' = FALSE
    /\ called' = "onDragEnd"
    /\ UNCHANGED <<constrained, axis, viewport, size, x, y>>

release == End /\ TRUE
disable == End /\ TRUE

replaceElement ==
  /\ dragging' = FALSE
  /\ x' = Kept(2, size)
  /\ y' = Kept(2, size)
  /\ called' = IF dragging THEN "onDragEnd" ELSE "none"
  /\ UNCHANGED <<constrained, axis, viewport, size>>

Ask(left, top) ==
  /\ x' = Kept(left, size)
  /\ y' = Kept(top, size)
  /\ called' = "onPositionChange"
  /\ UNCHANGED <<constrained, axis, viewport, size, dragging>>

askLeft == Ask(0, y) /\ TRUE
askRight == Ask(viewport - size, y) /\ TRUE
askBottom == Ask(x, viewport - size) /\ TRUE

resize ==
  /\ size' = IF size = 1 THEN 3 ELSE 1
  /\ x' = Kept(x, size')
  /\ y' = Kept(y, size')
  /\ called' = "none"
  /\ UNCHANGED <<constrained, axis, viewport, dragging>>

resizeViewport ==
  /\ viewport' = IF viewport = 5 THEN 7 ELSE 5
  /\ called' = "none"
  /\ UNCHANGED <<constrained, axis, size, x, y, dragging>>

constrain ==
  /\ constrained' = ~constrained
  /\ x' = KeptIf(constrained', x, size)
  /\ y' = KeptIf(constrained', y, size)
  /\ called' = "none"
  /\ UNCHANGED <<axis, viewport, size, dragging>>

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
  \/ release \/ disable \/ replaceElement \/ resizeViewport
  \/ askLeft \/ askRight \/ askBottom \/ resize \/ constrain

Spec == Init /\ [][Next]_vars

everyStateIsKnown ==
  /\ viewport \in Viewports
  /\ size \in Sizes
  /\ x \in 0..7
  /\ y \in 0..7
  /\ called \in Calls

Inside ==
  /\ x \in Offset..(viewport - size - Offset)
  /\ y \in Offset..(viewport - size - Offset)

Placed ==
  \/ called' = "onPositionChange"
  \/ size' # size
  \/ constrained' # constrained
  \/ replaceElement

aConstrainedWindowIsInTheLargestViewport ==
  constrained =>
    /\ x \in Offset..(7 - size - Offset)
    /\ y \in Offset..(7 - size - Offset)

aConstrainedWindowStaysInTheViewport ==
  [][(constrained' /\ (Placed \/ (Inside /\ viewport' = viewport))) => Inside']_vars

everyMoveOfItIsToldButOneThatKeepsItInside ==
  [][(x' # x \/ y' # y) =>
       (called' = "onPositionChange" \/ size' # size \/ constrained' # constrained \/ replaceElement)]_vars

aPointerMovesItOnlyInADrag == [][(~dragging /\ Moved) => (x' = x /\ y' = y)]_vars

anXDragMovesItsHeightOnlyToKeepItInside ==
  [][(axis = "x" /\ Moved) => y' = IF dragging THEN Kept(y, size) ELSE y]_vars

aDragStartsOnce == [][(called' = "onDragStart") = (~dragging /\ dragging')]_vars

aDragEndsOnce == [][(called' = "onDragEnd") = (dragging /\ ~dragging')]_vars
====
