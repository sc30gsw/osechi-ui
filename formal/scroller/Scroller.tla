---- MODULE Scroller ----

Clicks == {"none", "reaches", "swallowed"}

VARIABLES draggable, dragging, moved, swallowing, click
vars == <<draggable, dragging, moved, swallowing, click>>

Init ==
  /\ draggable \in BOOLEAN
  /\ dragging = FALSE
  /\ moved = FALSE
  /\ swallowing = FALSE
  /\ click = "none"

press ==
  /\ dragging' = (draggable \/ dragging)
  /\ moved' = (~draggable /\ moved)
  /\ swallowing' = FALSE
  /\ click' = "none"
  /\ UNCHANGED draggable

moveNear ==
  /\ click' = "none"
  /\ UNCHANGED <<draggable, dragging, moved, swallowing>>

moveFar ==
  /\ moved' = dragging
  /\ click' = "none"
  /\ UNCHANGED <<draggable, dragging, swallowing>>

LetGo ==
  /\ dragging' = FALSE
  /\ moved' = FALSE
  /\ swallowing' = (swallowing \/ moved)

release ==
  /\ LetGo
  /\ click' = "none"
  /\ UNCHANGED draggable

leave ==
  /\ dragging
  /\ LetGo
  /\ click' = "none"
  /\ UNCHANGED draggable

clickInside ==
  /\ swallowing' = FALSE
  /\ click' = IF swallowing THEN "swallowed" ELSE "reaches"
  /\ UNCHANGED <<draggable, dragging, moved>>

switchDraggable ==
  /\ draggable' = ~draggable
  /\ click' = "none"
  /\ UNCHANGED <<dragging, moved, swallowing>>

Next ==
  \/ press
  \/ moveNear
  \/ moveFar
  \/ release
  \/ leave
  \/ clickInside
  \/ switchDraggable

Spec == Init /\ [][Next]_vars

everyStateIsKnown ==
  /\ draggable \in BOOLEAN
  /\ dragging \in BOOLEAN
  /\ moved \in BOOLEAN
  /\ swallowing \in BOOLEAN
  /\ click \in Clicks

onlyADragMoves == moved => dragging

aDragStartsAtAPressWhileDraggable ==
  [][(~dragging /\ dragging') => (draggable /\ press)]_vars

onlyADragThatMovedArmsTheSwallow ==
  [][(~swallowing /\ swallowing') => (moved /\ ~dragging')]_vars

aDragSwallowsOneClickAtMost ==
  [][click' = "swallowed" => (swallowing /\ ~swallowing')]_vars

aNewPressForgetsTheSwallow == [][press => ~swallowing']_vars
====
