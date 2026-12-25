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
  /\ moved' = (~draggable /\ dragging /\ moved)
  /\ swallowing' = FALSE
  /\ click' = "none"
  /\ UNCHANGED draggable

moveNear ==
  /\ click' = "none"
  /\ UNCHANGED <<draggable, dragging, moved, swallowing>>

moveFar ==
  /\ moved' = (moved \/ dragging)
  /\ click' = "none"
  /\ UNCHANGED <<draggable, dragging, swallowing>>

release ==
  /\ dragging' = FALSE
  /\ moved' = FALSE
  /\ swallowing' = (swallowing \/ moved)
  /\ click' = "none"
  /\ UNCHANGED draggable

leave ==
  /\ dragging
  /\ dragging' = FALSE
  /\ click' = "none"
  /\ UNCHANGED <<draggable, moved, swallowing>>

noClickFollows ==
  /\ swallowing
  /\ swallowing' = FALSE
  /\ click' = "none"
  /\ UNCHANGED <<draggable, dragging, moved>>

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
  \/ noClickFollows
  \/ clickInside
  \/ switchDraggable

Spec == Init /\ [][Next]_vars

everyStateIsKnown ==
  /\ draggable \in BOOLEAN
  /\ dragging \in BOOLEAN
  /\ moved \in BOOLEAN
  /\ swallowing \in BOOLEAN
  /\ click \in Clicks

onlyADragMoves == [][(~moved /\ moved') => (dragging /\ moveFar)]_vars

aDragStartsAtAPressWhileDraggable ==
  [][(~dragging /\ dragging') => (draggable /\ press)]_vars

onlyTheReleaseOfADragThatMovedArmsTheSwallow ==
  [][(~swallowing /\ swallowing') => (moved /\ release)]_vars

aDragSwallowsOneClickAtMost ==
  [][click' = "swallowed" => (swallowing /\ ~swallowing')]_vars

aNewPressForgetsTheSwallow == [][press => ~swallowing']_vars
====
