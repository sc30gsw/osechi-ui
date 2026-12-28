---- MODULE FloatingWindow ----
EXTENDS Integers

Viewports == {5, 7}
Offset == 1
Sizes == {1, 5}
Calls ==
  {"none", "onDragStart", "onPositionChange", "onDragEnd", "onPositionChange onDragEnd"}

VARIABLES constrained, axis, viewport, size, x, y, dragging, called
vars == <<constrained, axis, viewport, size, x, y, dragging, called>>

Max(a, b) == IF a > b THEN a ELSE b
Min(a, b) == IF a < b THEN a ELSE b
KeptIn(bound, view, extent, value) ==
  IF bound THEN Max(Offset, Min(value, view - extent - Offset)) ELSE value

Kept(value) == KeptIn(constrained, viewport, size, value)

Init ==
  /\ constrained \in BOOLEAN
  /\ axis \in {"free", "x"}
  /\ viewport = 5
  /\ size = 1
  /\ x = 2
  /\ y = 2
  /\ dragging = FALSE
  /\ called = "onPositionChange"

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
    /\ x' = Kept(left)
    /\ y' = IF axis = "x" THEN Kept(y) ELSE Kept(top)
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
  /\ x' = Kept(2)
  /\ y' = Kept(2)
  /\ called' = IF dragging THEN "onPositionChange onDragEnd" ELSE "onPositionChange"
  /\ UNCHANGED <<constrained, axis, viewport, size>>

Ask(left, top) ==
  /\ x' = Kept(left)
  /\ y' = Kept(top)
  /\ called' = "onPositionChange"
  /\ UNCHANGED <<constrained, axis, viewport, size, dragging>>

askLeft == Ask(0, y) /\ TRUE
askRight == Ask(viewport - size, y) /\ TRUE
askBottom == Ask(x, viewport - size) /\ TRUE

Arrow(left, top) ==
  /\ left \in 0..5
  /\ top \in 0..5
  /\ x' = Kept(left)
  /\ y' = Kept(IF axis = "x" THEN y ELSE top)
  /\ called' = "onPositionChange"
  /\ UNCHANGED <<constrained, axis, viewport, size, dragging>>

arrowLeft == Arrow(x - 1, y) /\ TRUE
arrowRight == Arrow(x + 1, y) /\ TRUE
arrowUp == Arrow(x, y - 1) /\ TRUE
arrowDown == Arrow(x, y + 1) /\ TRUE
arrowDisabled == ~dragging /\ Ignored

StayInside ==
  /\ x' = KeptIn(constrained', viewport', size', x)
  /\ y' = KeptIn(constrained', viewport', size', y)
  /\ called' = IF x' = x /\ y' = y THEN "none" ELSE "onPositionChange"

resize ==
  /\ size' = IF size = 1 THEN 5 ELSE 1
  /\ UNCHANGED <<constrained, axis, viewport, dragging>>
  /\ StayInside

resizeViewport ==
  /\ viewport' = IF viewport = 5 THEN 7 ELSE 5
  /\ UNCHANGED <<constrained, axis, size, dragging>>
  /\ StayInside

constrain ==
  /\ constrained' = ~constrained
  /\ UNCHANGED <<axis, viewport, size, dragging>>
  /\ StayInside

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
  \/ arrowLeft \/ arrowRight \/ arrowUp \/ arrowDown \/ arrowDisabled
  \/ askLeft \/ askRight \/ askBottom \/ resize \/ constrain

Spec == Init /\ [][Next]_vars

everyStateIsKnown ==
  /\ viewport \in Viewports
  /\ size \in Sizes
  /\ x \in 0..7
  /\ y \in 0..7
  /\ called \in Calls

InsideAlong(value) ==
  /\ value >= Offset
  /\ value <= Max(Offset, viewport - size - Offset)

aConstrainedWindowIsInsideOrShowsItsNearEdge ==
  constrained => InsideAlong(x) /\ InsideAlong(y)

everyMoveOfItIsTold ==
  [][(x' # x \/ y' # y) => called' \in {"onPositionChange", "onPositionChange onDragEnd"}]_vars

aChangeOfItsRoomIsToldOnlyWhenItMoves ==
  [][(size' # size \/ viewport' # viewport \/ constrained' # constrained) =>
       (called' = "none") = (x' = x /\ y' = y)]_vars

aPointerMovesItOnlyInADrag == [][(~dragging /\ Moved) => (x' = x /\ y' = y)]_vars

Arrows == arrowLeft \/ arrowRight \/ arrowUp \/ arrowDown

anXAxisKeepsItsHeightFromTheArrows == [][(axis = "x" /\ Arrows) => y' = Kept(y)]_vars

anXDragMovesItsHeightOnlyToKeepItInside ==
  [][(axis = "x" /\ Moved) => y' = IF dragging THEN Kept(y) ELSE y]_vars

aDragStartsOnce == [][(called' = "onDragStart") = (~dragging /\ dragging')]_vars

aDragEndsOnce == [][(called' \in {"onDragEnd", "onPositionChange onDragEnd"}) = (dragging /\ ~dragging')]_vars
====
